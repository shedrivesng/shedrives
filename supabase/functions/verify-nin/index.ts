// SheDrives — `verify-nin` edge function. Verifies a user's NIN at sign-up
// against Smile Identity and confirms the official name matches the name they
// registered with, so a rider/driver can't sign up under someone else's identity.
//
//   POST { nin, fullName } -> { verified, matched, officialName?, reason? }
//
// The caller is identified from their Supabase JWT, and on a successful + matched
// lookup we stamp profiles.nin_verified via the service role (the client can't
// set it itself). Smile Identity credentials live in edge-function secrets:
//   SMILE_PARTNER_ID, SMILE_API_KEY, and optionally SMILE_BASE_URL
//   (defaults to PRODUCTION https://api.smileidentity.com — set it to the
//   sandbox https://testapi.smileidentity.com for local/test verification).
// If the credentials are absent we fall back to a permissive stub so local/demo
// sign-up still works — the real provider just drops in when the keys are set.
// NEVER ship without keys in production: the stub passes every NIN.
//
// We use Smile's synchronous "ID Verification" product (/v1/id_verification),
// authenticated with the HMAC signature scheme (no RSA key handling needed).
// Smile's NIN lookup also returns a base64 `Photo` of the registered person —
// that is the seam for the future selfie/face-gender check ([[face]]): compare a
// live selfie against `data.Photo` via Smile's Biometric KYC product.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const SMILE_PARTNER_ID = Deno.env.get('SMILE_PARTNER_ID') ?? '';
const SMILE_API_KEY = Deno.env.get('SMILE_API_KEY') ?? '';
const SMILE_BASE_URL = Deno.env.get('SMILE_BASE_URL') ?? 'https://api.smileidentity.com';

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

// Break a name into lowercased alphabetic tokens (drops punctuation, titles get
// kept but rarely overlap so they don't help a false match).
function tokens(name: string): string[] {
  return name
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1);
}

// Names match when the official name's tokens substantially appear in the
// claimed name. Two shared tokens (first + last) is the bar; a single-token
// official name passes on one shared token.
function namesMatch(claimed: string, official: string): boolean {
  const claimedSet = new Set(tokens(claimed));
  const officialTokens = tokens(official);
  if (officialTokens.length === 0) return false;
  const overlap = officialTokens.filter((t) => claimedSet.has(t)).length;
  return overlap >= 2 || (officialTokens.length === 1 && overlap === 1);
}

// Smile Identity request signature: base64( HMAC-SHA256(api_key, timestamp +
// partner_id + "sid_request") ). The same `timestamp` must be sent in the body.
async function smileSignature(timestamp: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(SMILE_API_KEY),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign(
    'HMAC',
    key,
    enc.encode(`${timestamp}${SMILE_PARTNER_ID}sid_request`),
  );
  return btoa(String.fromCharCode(...new Uint8Array(sig)));
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  try {
    const authHeader = req.headers.get('Authorization') ?? '';
    if (!authHeader) return json({ error: 'Missing authorization.' }, 401);
    const token = authHeader.replace(/^Bearer\s+/i, '');

    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser(token);
    if (userErr || !userData.user) return json({ error: 'Not signed in.' }, 401);
    const user = userData.user;

    const body = await req.json().catch(() => ({}));
    const nin = String(body.nin ?? '').trim();
    const fullName = String(body.fullName ?? '').trim();

    if (!/^\d{11}$/.test(nin)) {
      return json({ verified: false, matched: false, reason: 'NIN must be 11 digits.' });
    }
    if (!fullName) {
      return json({ verified: false, matched: false, reason: 'Missing name to match against.' });
    }

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // --- Stub seam: no provider keys configured -----------------------------
    if (!SMILE_PARTNER_ID || !SMILE_API_KEY) {
      console.warn('[verify-nin] No Smile Identity keys set — running PERMISSIVE STUB (every NIN passes). Set SMILE_PARTNER_ID and SMILE_API_KEY in production.');
      await admin
        .from('profiles')
        .update({ nin, nin_verified: true, nin_verified_at: new Date().toISOString() })
        .eq('id', user.id);
      return json({ verified: true, matched: true, officialName: fullName, reason: 'stub' });
    }

    // --- Real Smile Identity ID Verification --------------------------------
    const timestamp = new Date().toISOString();
    const signature = await smileSignature(timestamp);
    const res = await fetch(`${SMILE_BASE_URL}/v1/id_verification`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        partner_id: SMILE_PARTNER_ID,
        signature,
        timestamp,
        country: 'NG',
        id_type: 'NIN',
        id_number: nin,
        partner_params: {
          user_id: user.id,
          job_id: `nin-${user.id}-${Date.now()}`,
          job_type: 5, // Enhanced KYC / ID Verification
        },
      }),
    });

    // Smile returns HTTP 200 even for an unknown NIN (the verdict is in the
    // body). A non-2xx is therefore OUR problem — bad signature/keys (4xx) or an
    // outage (5xx) — so surface a retryable service error, not "fake NIN".
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      console.error(`[verify-nin] Smile HTTP ${res.status}: ${detail}`);
      return json({
        verified: false,
        matched: false,
        reason: 'NIN verification is temporarily unavailable. Please try again shortly.',
      }, 503);
    }

    const data = (await res.json()) as {
      ResultCode?: string;
      ResultText?: string;
      Actions?: { Verify_ID_Number?: string; Return_Personal_Info?: string };
      FullName?: string;
      Photo?: string; // base64 NIN photo — seam for the future face-match step.
    };

    const idVerified = data?.Actions?.Verify_ID_Number === 'Verified';
    const officialName = String(data?.FullName ?? '').trim();
    if (!idVerified || !officialName) {
      // Genuine "not found / invalid" — Smile returns 200 with a non-Verified
      // action. Log the code so the team can refine if a real NIN is rejected.
      console.warn(`[verify-nin] Smile not verified: code=${data?.ResultCode} text=${data?.ResultText}`);
      return json({
        verified: false,
        matched: false,
        reason: 'We could not find that NIN. Please check the number and try again.',
      });
    }

    const matched = namesMatch(fullName, officialName);
    if (matched) {
      await admin
        .from('profiles')
        .update({ nin, nin_verified: true, nin_verified_at: new Date().toISOString() })
        .eq('id', user.id);
    }

    return json({
      verified: true,
      matched,
      officialName,
      reason: matched ? undefined : 'The name on this NIN does not match your registered name.',
    });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'NIN verification failed.' }, 500);
  }
});
