// SheDrives — `sos-alert` edge function. Backend, zero-tap SOS fan-out.
//
//   POST { locationLink?: string } -> { sent, failed, total }
//
// When a user taps SOS, the app calls this with an optional live-location link.
// We look up the caller's trusted contacts (RLS-scoped to their own rows) and
// text EVERY one of them at once via Termii — paid by SheDrives, so it works
// even if the user has no airtime, and needs no "Send" tap on their device.
//
// Reuses the same Termii setup as the OTP `send-sms-hook`:
//   POST {TERMII_BASE_URL}/api/sms/send { to, from, sms, type:"plain", channel, api_key }
// Secrets (already configured for OTP): TERMII_API_KEY, TERMII_SENDER_ID,
//   TERMII_CHANNEL (default "dnd"), TERMII_BASE_URL (default api.ng.termii.com).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const API_KEY = Deno.env.get('TERMII_API_KEY') ?? '';
const SENDER_ID = Deno.env.get('TERMII_SENDER_ID') ?? 'N-Alert';
const CHANNEL = Deno.env.get('TERMII_CHANNEL') ?? 'dnd';
const BASE_URL = Deno.env.get('TERMII_BASE_URL') ?? 'https://api.ng.termii.com';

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

// Normalise a Nigerian number to Termii's format (234XXXXXXXXXX, no '+'):
// strip non-digits, drop a leading '+', turn a leading 0 into 234.
function normalizeNg(raw: string): string {
  let n = raw.replace(/[^\d+]/g, '');
  n = n.replace(/^\+/, '');
  if (n.startsWith('0')) n = `234${n.slice(1)}`;
  return n;
}

async function sendSms(to: string, sms: string): Promise<boolean> {
  try {
    const res = await fetch(`${BASE_URL}/api/sms/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to,
        from: SENDER_ID,
        sms,
        type: 'plain',
        channel: CHANNEL,
        api_key: API_KEY,
      }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body?.message_id) {
      console.error(`[sos-alert] Termii failed for ${to}: ${body?.message ?? res.status}`);
      return false;
    }
    return true;
  } catch (e) {
    console.error(`[sos-alert] Termii threw for ${to}:`, e);
    return false;
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  try {
    const authHeader = req.headers.get('Authorization') ?? '';
    if (!authHeader) return json({ error: 'Missing authorization.' }, 401);
    if (!API_KEY) return json({ error: 'SMS is not configured.' }, 500);

    // RLS-scoped client: it can only read THIS user's profile + trusted contacts.
    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) return json({ error: 'Not signed in.' }, 401);
    const user = userData.user;

    const body = await req.json().catch(() => ({}));
    const locationLink = typeof body.locationLink === 'string' ? body.locationLink : null;

    const [{ data: profile }, { data: contacts }] = await Promise.all([
      userClient.from('profiles').select('full_name, first_name').eq('id', user.id).maybeSingle(),
      userClient.from('trusted_contacts').select('phone').eq('user_id', user.id),
    ]);

    const numbers = (contacts ?? [])
      .map((c: { phone: string }) => normalizeNg(c.phone ?? ''))
      .filter((n: string) => n.length >= 11);

    if (numbers.length === 0) {
      return json({ sent: 0, failed: 0, total: 0, reason: 'no_contacts' });
    }

    const name = (profile?.full_name || profile?.first_name || 'A SheDrives user') as string;
    const sms =
      `SOS from SheDrives — ${name} needs help. Please check on them right away.` +
      (locationLink ? ` Live location: ${locationLink}` : '');

    const results = await Promise.all(numbers.map((to: string) => sendSms(to, sms)));
    const sent = results.filter(Boolean).length;

    return json({ sent, failed: results.length - sent, total: results.length });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'SOS alert failed.' }, 500);
  }
});
