import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

// Deletes the CALLING user's account. The platform validates the JWT
// (verify_jwt=true); we identify the caller from it, then delete them with the
// service role. Deleting the auth user cascades their profile + personal data;
// shared rides/reviews keep the row (rider_id set null) per migration 0015.
//
// The cascade does NOT touch object storage, so we also best-effort purge the
// user's media — Cloudinary (current) and the legacy Supabase Storage buckets —
// so a deleted account leaves no orphaned selfie/licence/vehicle files behind.
// Cleanup failures are logged but never fail the deletion (the account is gone
// either way); a leftover file can be swept later.

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

// --- Cloudinary cleanup -----------------------------------------------------
// Every asset a user owns lives under a deterministic, uid-scoped public_id
// prefix (see supabase/functions/cloudinary-sign):
//   shedrives/avatars/<uid>            public  (type=upload)
//   shedrives/verification/<uid>/...   private (type=authenticated)
//   shedrives/driver-docs/<uid>/...    private (type=authenticated)
// Delete by prefix per delivery type via the Cloudinary Admin API (Basic auth).
async function purgeCloudinary(uid: string): Promise<void> {
  const cloud = Deno.env.get("CLOUDINARY_CLOUD_NAME");
  const key = Deno.env.get("CLOUDINARY_API_KEY");
  const secret = Deno.env.get("CLOUDINARY_API_SECRET");
  if (!cloud || !key || !secret) {
    console.warn("purgeCloudinary skipped: Cloudinary env not set.");
    return;
  }
  const auth = btoa(`${key}:${secret}`);
  const targets: Array<{ type: string; prefix: string }> = [
    { type: "upload", prefix: `shedrives/avatars/${uid}` },
    { type: "authenticated", prefix: `shedrives/verification/${uid}/` },
    { type: "authenticated", prefix: `shedrives/driver-docs/${uid}/` },
  ];
  for (const t of targets) {
    try {
      const url =
        `https://api.cloudinary.com/v1_1/${cloud}/resources/image/${t.type}` +
        `?prefix=${encodeURIComponent(t.prefix)}`;
      const res = await fetch(url, {
        method: "DELETE",
        headers: { Authorization: `Basic ${auth}` },
      });
      if (!res.ok) {
        console.warn(`Cloudinary delete ${t.prefix} -> ${res.status}`);
      }
    } catch (e) {
      console.warn(`Cloudinary delete ${t.prefix} failed: ${e instanceof Error ? e.message : e}`);
    }
  }
}

// --- Legacy Supabase Storage cleanup ----------------------------------------
// Older accounts kept files at "<uid>/<file>" in these private/public buckets.
// New uploads go to Cloudinary, so this only clears leftovers.
async function purgeStorage(
  admin: ReturnType<typeof createClient>,
  uid: string,
): Promise<void> {
  for (const bucket of ["avatars", "verification", "driver-docs"]) {
    try {
      const { data: list } = await admin.storage.from(bucket).list(uid, { limit: 100 });
      if (list && list.length > 0) {
        const paths = list.map((o) => `${uid}/${o.name}`);
        await admin.storage.from(bucket).remove(paths);
      }
    } catch (e) {
      console.warn(`Storage purge ${bucket}/${uid} failed: ${e instanceof Error ? e.message : e}`);
    }
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return json({ error: { message: "Missing authorization header." } }, 401);

  const url = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  // Identify the caller from their token.
  const userClient = createClient(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const {
    data: { user },
    error: userErr,
  } = await userClient.auth.getUser();
  if (userErr || !user) return json({ error: { message: "Not authenticated." } }, 401);

  const admin = createClient(url, serviceKey);

  // Purge the user's media first (we still have the uid). Best-effort — never
  // block the deletion on a cleanup hiccup.
  await purgeCloudinary(user.id);
  await purgeStorage(admin, user.id);

  // Delete the account with admin privileges.
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    console.error(`delete-account failed for ${user.id}: ${error.message}`);
    return json({ error: { message: error.message } }, 500);
  }

  return json({ success: true }, 200);
});
