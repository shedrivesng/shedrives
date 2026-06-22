// SheDrives — `verify-nin` edge function. Verifies a user's NIN at sign-up
// against Dojah and confirms the official name matches the name they registered
// with, so a rider/driver can't sign up under someone else's identity.
//
//   POST { nin, fullName } -> { verified, matched, officialName?, reason? }
//
// The caller is identified from their Supabase JWT, and on a successful + matched
// lookup we stamp profiles.nin_verified via the service role (the client can't
// set it itself). Dojah credentials live in edge-function secrets:
//   DOJAH_APP_ID, DOJAH_API_KEY, and optionally DOJAH_BASE_URL
//   (defaults to LIVE: https://api.dojah.io — set it to https://sandbox.dojah.io
//   only for local/sandbox testing).
// If the credentials are absent we fall back to a permissive stub so local/demo
// sign-up still works — the real provider just drops in when the keys are set.
// NEVER ship without keys in production: the stub passes every NIN.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const DOJAH_APP_ID = Deno.env.get('DOJAH_APP_ID') ?? '';
const DOJAH_API_KEY = Deno.env.get('DOJAH_API_KEY') ?? '';
const DOJAH_BASE_URL = Deno.env.get('DOJAH_BASE_URL') ?? 'https://api.dojah.io';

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
    if (!DOJAH_APP_ID || !DOJAH_API_KEY) {
      console.warn('[verify-nin] No Dojah keys set — running PERMISSIVE STUB (every NIN passes). Set DOJAH_APP_ID and DOJAH_API_KEY in production.');
      await admin
        .from('profiles')
        .update({ nin, nin_verified: true, nin_verified_at: new Date().toISOString() })
        .eq('id', user.id);
      return json({ verified: true, matched: true, officialName: fullName, reason: 'stub' });
    }

    // --- Real Dojah lookup --------------------------------------------------
    const res = await fetch(`${DOJAH_BASE_URL}/api/v1/kyc/nin?nin=${encodeURIComponent(nin)}`, {
      headers: { AppId: DOJAH_APP_ID, Authorization: DOJAH_API_KEY },
    });
    if (!res.ok) {
      // A 404 means the NIN genuinely doesn't exist — reject it as fake. Any
      // other status is OUR problem (401 bad keys, 402/insufficient wallet,
      // 5xx outage), so don't accuse a real NIN of being fake — surface a
      // retryable service error instead and log the detail for the team.
      if (res.status === 404) {
        return json({
          verified: false,
          matched: false,
          reason: 'We could not find that NIN. Please check the number and try again.',
        });
      }
      const detail = await res.text().catch(() => '');
      console.error(`[verify-nin] Dojah error ${res.status}: ${detail}`);
      return json({
        verified: false,
        matched: false,
        reason: 'NIN verification is temporarily unavailable. Please try again shortly.',
      }, 503);
    }
    const payload = (await res.json()) as {
      entity?: { first_name?: string; last_name?: string; middle_name?: string };
    };
    const e = payload.entity;
    if (!e) {
      return json({ verified: false, matched: false, reason: 'We could not find that NIN.' });
    }

    const officialName = [e.first_name, e.middle_name, e.last_name]
      .filter(Boolean)
      .join(' ')
      .trim();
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
