// SheDrives — `paystack` edge function. Two actions for the driver subscription
// flow, both server-authoritative (the client never sends an amount):
//
//   { action: 'initialize', plan }  -> creates a Paystack transaction priced by
//        subscription_plan_amount(), records a 'pending' payment, and returns
//        the authorization_url the app opens in a browser.
//   { action: 'verify', reference } -> confirms the charge with Paystack and, if
//        successful, activates the subscription via confirm_subscription_payment.
//
// The caller is identified from their Supabase JWT (Authorization header), so
// the pending payment is always recorded against the real signed-in driver.
// Activation runs through the service role after Paystack confirms the money.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const PAYSTACK_SECRET = Deno.env.get('PAYSTACK_SECRET_KEY')!;
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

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

    // User-scoped client: RPCs run as the signed-in driver (auth.uid()). It MUST
    // be built with the anon key — a service-role client won't resolve the caller
    // from the forwarded JWT, so getUser() returns no user (401). The token is
    // also passed to getUser() explicitly rather than relying on a session.
    const token = authHeader.replace(/^Bearer\s+/i, '');
    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    // Service-role client: only used to call confirm_subscription_payment.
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
      const plan = body.plan as string;
      if (plan !== 'daily' && plan !== 'weekly' && plan !== 'monthly') {
        return json({ error: 'Unknown plan.' }, 400);
      }

      // How the driver wants to pay/auto-renew. 'card' captures a card token;
      // 'direct_debit' opens Paystack's bank channel, where the driver enters
      // their account and authorises a reusable mandate. Both yield an
      // `authorization` we re-charge later (see charge-renewals).
      const method = (body.method as string) === 'direct_debit' ? 'direct_debit' : 'card';
      const channels = method === 'direct_debit' ? ['bank'] : ['card'];

      // The driver's email — Paystack requires a non-empty one. Phone-OTP
      // signups can have email = "" (empty, not null), so use || + trim to fall
      // through to a placeholder built from the user id when it's blank.
      const metaEmail = user.user_metadata?.email as string | undefined;
      const email =
        user.email?.trim() ||
        metaEmail?.trim() ||
        `driver+${user.id}@shedrives.ng`;

      const reference = `sd_${user.id.slice(0, 8)}_${Date.now()}`;

      // Record the pending payment (priced + bound to the driver server-side).
      const { data: amount, error: recErr } = await userClient.rpc('record_pending_payment', {
        p_plan: plan,
        p_reference: reference,
      });
      if (recErr) return json({ error: recErr.message }, 400);

      const callbackUrl = (body.callbackUrl as string) ?? 'shedrivesdriver://paystack-callback';

      const initRes = await fetch('https://api.paystack.co/transaction/initialize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${PAYSTACK_SECRET}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          amount: (amount as number) * 100, // Paystack works in kobo.
          currency: 'NGN',
          reference,
          callback_url: callbackUrl,
          // Restrict the hosted page to the chosen instrument so we always get a
          // reusable authorization back (card token, or Direct Debit mandate).
          channels,
          metadata: { driver_id: user.id, plan, reference, method },
        }),
      });
      const initJson = await initRes.json();
      if (!initRes.ok || !initJson.status) {
        return json({ error: initJson.message ?? 'Could not start payment.' }, 400);
      }

      return json({
        authorizationUrl: initJson.data.authorization_url,
        accessCode: initJson.data.access_code,
        reference,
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
      // Guard: the transaction must belong to this driver.
      if (tx.metadata?.driver_id && tx.metadata.driver_id !== user.id) {
        return json({ error: 'Payment does not belong to you.' }, 403);
      }

      // Work out the instrument from the authorization Paystack returns. A card
      // has channel 'card'; a Direct Debit mandate comes back as 'bank' /
      // 'direct_debit'. For DD we store the bank + account last4 (no expiry);
      // for a card, brand + expiry.
      const auth = tx.authorization;
      const channel = (auth?.channel ?? tx.channel) as string | undefined;
      const isDD = channel === 'bank' || channel === 'direct_debit';
      const method = isDD ? 'direct_debit' : 'card';
      const exp =
        !isDD && auth?.exp_month && auth?.exp_year
          ? `${auth.exp_month}/${String(auth.exp_year).slice(-2)}`
          : null;
      const last4 = auth?.last4 ?? null;
      const brand = isDD ? (auth?.bank ?? null) : (auth?.brand ?? null);

      // Successful debit → activate now (and persist the instrument).
      if (tx.status === 'success') {
        const { data: sub, error: confErr } = await admin.rpc('confirm_subscription_payment', {
          p_reference: reference,
          p_auth_code: auth?.authorization_code ?? null,
          p_last4: last4,
          p_brand: brand,
          p_exp: exp,
          p_method: method,
        });
        if (confErr) return json({ error: confErr.message }, 400);
        return json({ status: 'success', subscription: sub });
      }

      // Direct Debit mandate authorised but not yet charged — bank activation
      // can take hours. Record a 'pending' subscription so the app shows
      // "Activating…"; the charge.success webhook flips it to active later.
      if (isDD && auth?.authorization_code) {
        const plan = (tx.metadata?.plan as string) ?? null;
        if (plan) {
          const { error: ddErr } = await admin.rpc('save_dd_mandate_pending', {
            p_driver: user.id,
            p_plan: plan,
            p_auth_code: auth.authorization_code,
            p_last4: last4,
            p_bank: brand,
          });
          if (ddErr) return json({ error: ddErr.message }, 400);
          const { data: sub } = await admin
            .from('driver_subscriptions')
            .select('*')
            .eq('driver_id', user.id)
            .maybeSingle();
          return json({ status: 'pending', subscription: sub });
        }
      }

      return json({ status: tx.status, subscription: null });
    }

    // --- banks: Nigerian bank list (name + code) for the payout dropdown ------
    if (action === 'banks') {
      const res = await fetch(
        'https://api.paystack.co/bank?country=nigeria&currency=NGN&perPage=100',
        { headers: { Authorization: `Bearer ${PAYSTACK_SECRET}` } },
      );
      const jsonRes = await res.json();
      if (!res.ok || !jsonRes.status) {
        return json({ error: jsonRes.message ?? 'Could not load banks.' }, 400);
      }
      const seen = new Set<string>();
      const banks = (jsonRes.data as { name: string; code: string }[])
        .filter((b) => b.code && b.name && !seen.has(b.code) && seen.add(b.code))
        .map((b) => ({ name: b.name, code: b.code }))
        .sort((a, b) => a.name.localeCompare(b.name));
      return json({ banks });
    }

    // --- resolve: account number + bank code -> the real account name --------
    if (action === 'resolve') {
      const accountNumber = String(body.accountNumber ?? '').replace(/\D/g, '');
      const bankCode = String(body.bankCode ?? '');
      if (accountNumber.length !== 10 || !bankCode) {
        return json({ error: 'Enter a 10-digit account number and pick a bank.' }, 400);
      }
      const res = await fetch(
        `https://api.paystack.co/bank/resolve?account_number=${accountNumber}&bank_code=${encodeURIComponent(bankCode)}`,
        { headers: { Authorization: `Bearer ${PAYSTACK_SECRET}` } },
      );
      const jsonRes = await res.json();
      if (!res.ok || !jsonRes.status) {
        return json({ error: jsonRes.message ?? 'Could not verify that account.' }, 400);
      }
      return json({ accountName: jsonRes.data.account_name as string });
    }

    return json({ error: 'Unknown action.' }, 400);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'Unexpected error.' }, 500);
  }
});
