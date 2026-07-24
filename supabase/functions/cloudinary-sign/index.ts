// SheDrives — `cloudinary-sign` edge function. Issues short-lived, scoped
// Cloudinary upload signatures so the apps can upload media bytes DIRECTLY to
// Cloudinary without ever holding the API secret. The secret lives only here.
//
//   { kind: 'avatar' | 'selfie' | 'driver-doc', slots?: string[] }
//        -> returns one signed descriptor per file. The client appends the bytes
//           (as a data: URI) plus `api_key` + `signature` and POSTs straight to
//           Cloudinary's upload endpoint.
//
//   { action: 'destroy', kind: 'avatar' }
//        -> the function deletes the caller's avatar from Cloudinary itself
//           (low-frequency, so no need to round-trip a signature to the client).
//
// SECURITY: the public_id is ALWAYS derived from the caller's Supabase user id
// (resolved from their JWT), never from the request body. A driver therefore can
// only ever write/overwrite assets inside their own `<uid>` folder — the client
// cannot point an upload at someone else's path.
//
//   avatars      -> shedrives/avatars/<uid>            public  (type=upload)
//   selfies      -> shedrives/verification/<uid>/selfie  private (type=authenticated)
//   driver docs  -> shedrives/driver-docs/<uid>/<slot>   private (type=authenticated)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const CLOUD_NAME = Deno.env.get('CLOUDINARY_CLOUD_NAME')!;
const API_KEY = Deno.env.get('CLOUDINARY_API_KEY')!;
const API_SECRET = Deno.env.get('CLOUDINARY_API_SECRET')!;
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });
}

// Cloudinary's signature: sort the params alphabetically by name, join as
// `name=value` with `&`, append the API secret, then SHA-1 hex digest. The set
// of signed params must EXACTLY match what the client sends back (minus `file`,
// `api_key`, `cloud_name` and `resource_type`, which are never signed).
async function sign(params: Record<string, string>): Promise<string> {
  const toSign =
    Object.keys(params)
      .sort()
      .map((k) => `${k}=${params[k]}`)
      .join('&') + API_SECRET;
  const digest = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(toSign));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Slots are file labels (e.g. 'license-front', 'vehicle-interior-0'). Keep them
// to a safe charset so they can't smuggle path tricks into the public_id.
function safeSlot(s: string): string {
  return String(s).toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40) || 'file';
}

// A Cloudinary *URL* signature (distinct from the upload/API signature above,
// which is the full SHA-1 hex): base64url(sha1(source + secret)) truncated to 8
// chars, wrapped as `s--…--`. No transformation/version is part of the source,
// so `source` is just the public_id. This is what lets us DELIVER a private
// (type=authenticated) asset — a driver document — for viewing.
async function signedDeliveryUrl(publicId: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-1',
    new TextEncoder().encode(publicId + API_SECRET),
  );
  const b64 = btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  const sig = b64.slice(0, 8);
  return `https://res.cloudinary.com/${CLOUD_NAME}/image/authenticated/s--${sig}--/${publicId}`;
}

function publicIdFor(kind: string, uid: string, slot: string): string {
  if (kind === 'avatar') return `shedrives/avatars/${uid}`;
  if (kind === 'selfie') return `shedrives/verification/${uid}/selfie`;
  return `shedrives/driver-docs/${uid}/${safeSlot(slot)}`;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  try {
    const authHeader = req.headers.get('Authorization') ?? '';
    if (!authHeader) return json({ error: 'Missing authorization.' }, 401);

    // Resolve the caller from their JWT (anon key + forwarded token, like the
    // paystack function) so the public_id is bound to the real signed-in user.
    const token = authHeader.replace(/^Bearer\s+/i, '');
    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser(token);
    if (userErr || !userData.user) return json({ error: 'Not signed in.' }, 401);
    const uid = userData.user.id;

    const body = await req.json().catch(() => ({}));
    const kind = body.kind as string;
    if (kind !== 'avatar' && kind !== 'selfie' && kind !== 'driver-doc') {
      return json({ error: 'Unknown kind.' }, 400);
    }
    const isPrivate = kind !== 'avatar';

    // --- destroy (avatar only) ---------------------------------------------
    if (body.action === 'destroy') {
      if (kind !== 'avatar') return json({ error: 'Only avatars can be destroyed.' }, 400);
      const publicId = publicIdFor('avatar', uid, '');
      const timestamp = Math.floor(Date.now() / 1000).toString();
      const signature = await sign({ invalidate: 'true', public_id: publicId, timestamp });
      const form = new FormData();
      form.append('public_id', publicId);
      form.append('invalidate', 'true');
      form.append('timestamp', timestamp);
      form.append('api_key', API_KEY);
      form.append('signature', signature);
      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/destroy`,
        { method: 'POST', body: form },
      );
      const out = await res.json().catch(() => ({}));
      if (!res.ok) return json({ error: out?.error?.message ?? 'Destroy failed.' }, 400);
      return json({ ok: true, result: out.result });
    }

    // --- deliver (view a private/authenticated asset) -----------------------
    // The apps store only the public_id for private KYC docs; to DISPLAY one we
    // mint a signed delivery URL here (the secret never leaves the server). Hard-
    // scoped to the caller's OWN driver-docs folder, so a driver can only ever
    // view their own documents — any id outside their prefix is silently dropped.
    if (body.action === 'deliver') {
      if (kind !== 'driver-doc') return json({ error: 'Only driver docs can be delivered.' }, 400);
      const ids: string[] = Array.isArray(body.publicIds) ? body.publicIds : [];
      const prefix = `shedrives/driver-docs/${uid}/`;
      const urls: Record<string, string> = {};
      for (const raw of ids) {
        const publicId = String(raw);
        if (!publicId.startsWith(prefix)) continue;
        urls[publicId] = await signedDeliveryUrl(publicId);
      }
      return json({ urls });
    }

    // --- sign uploads -------------------------------------------------------
    // One descriptor per slot. avatar/selfie are single-file (slot is ignored);
    // driver-doc takes a list of slots.
    const slots: string[] =
      kind === 'driver-doc'
        ? (Array.isArray(body.slots) ? body.slots : [])
        : [kind]; // single placeholder slot
    if (kind === 'driver-doc' && slots.length === 0) {
      return json({ error: 'No slots provided.' }, 400);
    }

    const timestamp = Math.floor(Date.now() / 1000).toString();
    const uploads = await Promise.all(
      slots.map(async (slot) => {
        const publicId = publicIdFor(kind, uid, slot);
        // Params that get BOTH signed and sent. Keep this object in sync with the
        // form the client builds in packages/api/src/cloudinary.ts.
        const params: Record<string, string> = {
          public_id: publicId,
          timestamp,
          overwrite: 'true',
          invalidate: 'true',
        };
        if (isPrivate) params.type = 'authenticated';
        const signature = await sign(params);
        return {
          slot,
          publicId,
          // PDFs are accepted by the image pipeline, so 'image' covers photos and
          // document scans alike — and keeps signed delivery trivial later.
          endpoint: `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
          params,
          signature,
        };
      }),
    );

    return json({ cloudName: CLOUD_NAME, apiKey: API_KEY, uploads });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'Unexpected error.' }, 500);
  }
});
