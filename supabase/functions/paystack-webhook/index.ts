// SheDrives — `paystack-webhook` edge function. Paystack POSTs here on payment
// events (configure this function's URL in Paystack Dashboard → Settings → API
// Keys & Webhooks). It's the resilient activation path: even if the driver
// closes the app before the client's verify call runs, this still activates the
// subscription once Paystack reports the charge succeeded.
//
// MUST be deployed with JWT verification OFF (Paystack sends no Supabase JWT).
// Authenticity is proven instead by the x-paystack-signature header: an
// HMAC-SHA512 of the raw request body keyed with our Paystack secret.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const PAYSTACK_SECRET = Deno.env.get('PAYSTACK_SECRET_KEY')!;
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

// Constant-time HMAC-SHA512 hex of `body` keyed with the Paystack secret.
async function sign(body: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(PAYSTACK_SECRET),
    { name: 'HMAC', hash: 'SHA-512' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  const raw = await req.text();
  const signature = req.headers.get('x-paystack-signature') ?? '';
  const expected = await sign(raw);
  if (signature !== expected) {
    return new Response('Invalid signature', { status: 401 });
  }

  let event: {
    event?: string;
    data?: {
      reference?: string;
      channel?: string;
      authorization?: {
        authorization_code?: string;
        last4?: string;
        brand?: string;
        bank?: string;
        channel?: string;
        exp_month?: string;
        exp_year?: string;
      };
      metadata?: {
        kind?: string;
        scheduled_ride_id?: string;
      };
    };
  };
  try {
    event = JSON.parse(raw);
  } catch {
    return new Response('Bad payload', { status: 400 });
  }

  // Only successful charges do anything. Acknowledge everything else with 200 so
  // Paystack stops retrying.
  if (event.event === 'charge.success' && event.data?.reference) {
    const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Rider deschedule fee (from the `ride-fee` function). Bank transfers can
    // clear after the app has closed, so this is the resilient path that drops
    // the scheduled ride once the money lands. Idempotent — deleting a row the
    // client's verify already removed simply matches nothing.
    if (event.data.metadata?.kind === 'deschedule_fee') {
      const scheduledRideId = event.data.metadata.scheduled_ride_id;
      if (scheduledRideId) {
        const { error } = await admin.from('scheduled_rides').delete().eq('id', scheduledRideId);
        if (error) console.error('deschedule_fee delete failed:', error.message);
      }
      return new Response('ok', { status: 200 });
    }

    // Persist the reusable instrument too, so auto-renewal can re-charge it.
    // Direct Debit mandates report channel 'bank'/'direct_debit'; cards 'card'.
    const auth = event.data.authorization;
    const channel = auth?.channel ?? event.data.channel;
    const isDD = channel === 'bank' || channel === 'direct_debit';
    const method = isDD ? 'direct_debit' : 'card';
    const exp =
      !isDD && auth?.exp_month && auth?.exp_year
        ? `${auth.exp_month}/${String(auth.exp_year).slice(-2)}`
        : null;
    const { error } = await admin.rpc('confirm_subscription_payment', {
      p_reference: event.data.reference,
      p_auth_code: auth?.authorization_code ?? null,
      p_last4: auth?.last4 ?? null,
      p_brand: isDD ? (auth?.bank ?? null) : (auth?.brand ?? null),
      p_exp: exp,
      p_method: method,
    });
    // Unknown reference (e.g. a charge made outside this app) is not an error
    // we should make Paystack retry — log and still 200.
    if (error) console.error('confirm_subscription_payment failed:', error.message);
  }

  return new Response('ok', { status: 200 });
});
