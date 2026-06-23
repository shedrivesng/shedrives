// SheDrives — `ride-fee` edge function. One-off rider fees paid through Paystack,
// currently just the deschedule (cancellation) fee. Like the driver subscription
// flow it is server-authoritative: the client never sends an amount.
//
//   { action: 'initialize', scheduledRideId } -> prices the fee at 20% of the
//        scheduled ride's stored fare, opens a Paystack checkout restricted to
//        BANK channels only (no card, per product decision for riders), and
//        returns the authorization_url the app opens in a browser.
//   { action: 'verify', reference } -> confirms the charge with Paystack and, if
//        it succeeded, deletes the scheduled ride (the deschedule only happens
//        once the money is in). The paystack-webhook does the same as a backstop
//        for bank transfers, which can clear asynchronously after the app closes.
//
// The caller is identified from their Supabase JWT, and the scheduled ride is
// read through the user-scoped client so RLS guarantees it's really theirs.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const PAYSTACK_SECRET = Deno.env.get('PAYSTACK_SECRET_KEY')!;
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

// Riders pay 20% of the trip fare to deschedule. Kept in sync with the figure
// the deschedule screen previews to the rider before checkout.
const DESCHEDULE_FEE_RATE = 0.2;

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

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  try {
    const authHeader = req.headers.get('Authorization') ?? '';
    if (!authHeader) return json({ error: 'Missing authorization.' }, 401);

    // User-scoped client (anon key + forwarded JWT) so scheduled_rides RLS scopes
    // reads to the signed-in rider. Service-role client only for the deletion.
    const token = authHeader.replace(/^Bearer\s+/i, '');
    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: userData, error: userErr } = await userClient.auth.getUser(token);
    if (userErr || !userData.user) return json({ error: 'Not signed in.' }, 401);
    const user = userData.user;

    const body = await req.json().catch(() => ({}));
    const action = body.action as string;

    // --- initialize ---------------------------------------------------------
    if (action === 'initialize') {
      const scheduledRideId = body.scheduledRideId as string;
      if (!scheduledRideId) return json({ error: 'Missing scheduled ride.' }, 400);

      // RLS only returns the row if it belongs to this rider.
      const { data: ride, error: rideErr } = await userClient
        .from('scheduled_rides')
        .select('id, price')
        .eq('id', scheduledRideId)
        .maybeSingle();
      if (rideErr) return json({ error: rideErr.message }, 400);
      if (!ride) return json({ error: 'Scheduled ride not found.' }, 404);

      const fee = Math.round((Number(ride.price) || 0) * DESCHEDULE_FEE_RATE);
      if (fee <= 0) return json({ error: 'No fee is due for this ride.' }, 400);

      // Paystack needs a non-empty email. Phone-OTP signups can have email = ""
      // (empty, not null), so fall through to a per-user placeholder.
      const metaEmail = user.user_metadata?.email as string | undefined;
      const email = user.email?.trim() || metaEmail?.trim() || `rider+${user.id}@shedrives.ng`;

      const reference = `sdfee_${user.id.slice(0, 8)}_${Date.now()}`;
      const callbackUrl = (body.callbackUrl as string) ?? 'shedrives://paystack-callback';

      const initRes = await fetch('https://api.paystack.co/transaction/initialize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${PAYSTACK_SECRET}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          amount: fee * 100, // Paystack works in kobo.
          currency: 'NGN',
          reference,
          callback_url: callbackUrl,
          // Bank only — no card channel for rider fees.
          channels: ['bank', 'bank_transfer'],
          metadata: {
            kind: 'deschedule_fee',
            scheduled_ride_id: scheduledRideId,
            user_id: user.id,
            reference,
          },
        }),
      });
      const initJson = await initRes.json();
      if (!initRes.ok || !initJson.status) {
        return json({ error: initJson.message ?? 'Could not start payment.' }, 400);
      }

      return json({
        authorizationUrl: initJson.data.authorization_url,
        reference,
        amount: fee,
      });
    }

    // --- verify -------------------------------------------------------------
    if (action === 'verify') {
      const reference = body.reference as string;
      if (!reference) return json({ error: 'Missing reference.' }, 400);

      const verifyRes = await fetch(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
        { headers: { Authorization: `Bearer ${PAYSTACK_SECRET}` } }
      );
      const verifyJson = await verifyRes.json();
      if (!verifyRes.ok || !verifyJson.status) {
        return json({ error: verifyJson.message ?? 'Could not verify payment.' }, 400);
      }

      const tx = verifyJson.data;
      // Guard: the transaction must be a deschedule fee belonging to this rider.
      if (tx.metadata?.user_id && tx.metadata.user_id !== user.id) {
        return json({ error: 'Payment does not belong to you.' }, 403);
      }
      const scheduledRideId = (tx.metadata?.scheduled_ride_id as string) ?? null;

      // Paid → drop the scheduled ride now (idempotent: deleting a row that the
      // webhook already removed simply matches nothing).
      if (tx.status === 'success') {
        if (scheduledRideId) {
          await admin.from('scheduled_rides').delete().eq('id', scheduledRideId);
        }
        return json({ status: 'success', scheduledRideId });
      }

      // Bank transfer not yet cleared — the webhook will deschedule it later.
      return json({ status: tx.status, scheduledRideId });
    }

    return json({ error: 'Unknown action.' }, 400);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'Unexpected error.' }, 500);
  }
});
