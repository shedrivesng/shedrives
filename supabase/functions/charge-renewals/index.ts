// SheDrives — `charge-renewals` edge function. The auto-renewal engine.
//
// A daily pg_cron job (migration 0029) POSTs here. We find every subscription
// that is due (active, auto_renew on, period ended) AND has a saved Paystack
// card token, then re-charge that token with Paystack's charge_authorization
// API — no driver interaction. On success confirm_subscription_payment extends
// the period; on failure we record why so the app can prompt for a new card.
//
// MUST be deployed with JWT verification OFF — the scheduler sends no Supabase
// JWT. Instead the cron sends a secret `x-cron-key` header which we validate
// against a Vault-stored secret via is_valid_cron_key().
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const PAYSTACK_SECRET = Deno.env.get('PAYSTACK_SECRET_KEY')!;
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

// Paystack's authorization carries exp_month ("06") + exp_year ("2026").
function formatExp(auth: { exp_month?: string; exp_year?: string } | undefined): string | null {
  if (!auth?.exp_month || !auth?.exp_year) return null;
  return `${auth.exp_month}/${auth.exp_year.slice(-2)}`;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Authenticate the cron caller against the Vault-stored secret.
  const cronKey = req.headers.get('x-cron-key') ?? '';
  const { data: ok } = await admin.rpc('is_valid_cron_key', { p_key: cronKey });
  if (!ok) return json({ error: 'Forbidden.' }, 403);

  // Due subscriptions that have a re-chargeable card token.
  const { data: due, error } = await admin
    .from('driver_subscriptions')
    .select('driver_id, plan, payment_method, paystack_authorization_code')
    .eq('status', 'active')
    .eq('auto_renew', true)
    .not('paystack_authorization_code', 'is', null)
    .lte('current_period_end', new Date().toISOString());
  if (error) return json({ error: error.message }, 500);

  const results: { driver: string; ok: boolean; reason?: string }[] = [];

  for (const sub of due ?? []) {
    try {
      // Paystack needs the customer's email on every charge.
      const { data: u } = await admin.auth.admin.getUserById(sub.driver_id);
      const metaEmail = u.user?.user_metadata?.email as string | undefined;
      const email =
        u.user?.email?.trim() || metaEmail?.trim() || `driver+${sub.driver_id}@shedrives.ng`;

      const reference = `sd_renew_${sub.driver_id.slice(0, 8)}_${Date.now()}`;

      // Price + record the pending renewal (server-side amount).
      const { data: amount, error: recErr } = await admin.rpc('record_pending_payment_for', {
        p_driver: sub.driver_id,
        p_plan: sub.plan,
        p_reference: reference,
      });
      if (recErr) throw new Error(recErr.message);

      // Charge the saved card (synchronous — Paystack returns the final status).
      const res = await fetch('https://api.paystack.co/transaction/charge_authorization', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${PAYSTACK_SECRET}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          amount: (amount as number) * 100,
          authorization_code: sub.paystack_authorization_code,
          currency: 'NGN',
          reference,
          metadata: { driver_id: sub.driver_id, plan: sub.plan, reference, renewal: true },
        }),
      });
      const j = await res.json();

      if (res.ok && j.status && j.data?.status === 'success') {
        const a = j.data.authorization;
        const isDD = sub.payment_method === 'direct_debit';
        await admin.rpc('confirm_subscription_payment', {
          p_reference: reference,
          p_auth_code: a?.authorization_code ?? null,
          p_last4: a?.last4 ?? null,
          p_brand: isDD ? (a?.bank ?? null) : (a?.brand ?? null),
          p_exp: isDD ? null : formatExp(a),
          p_method: isDD ? 'direct_debit' : 'card',
        });
        results.push({ driver: sub.driver_id, ok: true });
      } else {
        const reason = j.data?.gateway_response ?? j.message ?? 'Charge failed.';
        await admin.rpc('fail_pending_payment', { p_reference: reference, p_error: reason });
        results.push({ driver: sub.driver_id, ok: false, reason });
      }
    } catch (e) {
      results.push({
        driver: sub.driver_id,
        ok: false,
        reason: e instanceof Error ? e.message : 'Unexpected error.',
      });
    }
  }

  return json({ processed: results.length, results });
});
