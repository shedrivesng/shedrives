// Driver subscriptions (migrations 0022 + 0028). Drivers pay SheDrives a
// weekly/monthly access fee via Paystack. Subscribing is a two-step flow:
//   1. initializeSubscription(plan) -> the `paystack` edge function prices the
//      plan server-side, records a 'pending' payment, and returns a Paystack
//      checkout URL the app opens in a browser.
//   2. After the driver pays, verifySubscription(reference) confirms the charge
//      and activates the sub (a Paystack webhook does the same as a backstop).
// The backend stays the single source of truth for active/inactive (the
// referral bonus reads profiles.subscription_status, kept in sync server-side).
import { supabase } from './client';

// A non-2xx edge-function response makes supabase-js throw a FunctionsHttpError
// whose `message` is generic ("...non-2xx status code"). The real reason lives in
// the JSON body, reachable via `error.context` (the raw Response). Unwrap it so
// callers surface the actual backend/Paystack message instead of a generic one.
async function unwrapFunctionError(error: unknown): Promise<Error> {
  const ctx = (error as { context?: Response } | null)?.context;
  if (ctx && typeof ctx.json === 'function') {
    try {
      const body = await ctx.json();
      if (body?.error) return new Error(body.error as string);
    } catch {
      // Body wasn't JSON — fall through to the original error.
    }
  }
  return error instanceof Error ? error : new Error('Request failed.');
}

export type SubscriptionPlanId = 'weekly' | 'monthly';
// 'pending' = a Direct Debit mandate authorised but not yet charged (no access
// granted yet). It flips to 'active' once the first debit clears.
export type SubscriptionState = 'active' | 'pending' | 'cancelled' | 'expired';
export type PaymentMethod = 'card' | 'direct_debit';
export type MandateStatus = 'pending' | 'active' | null;

export type DriverSubscription = {
  plan: SubscriptionPlanId;
  amount: number;
  status: SubscriptionState;
  autoRenew: boolean;
  startedAt: string;
  currentPeriodEnd: string;
  cancelledAt: string | null;
  paymentMethod: PaymentMethod;
  mandateStatus: MandateStatus;
};

type SubscriptionRow = {
  driver_id: string;
  plan: SubscriptionPlanId;
  amount: number;
  status: SubscriptionState;
  auto_renew: boolean;
  started_at: string;
  current_period_end: string;
  cancelled_at: string | null;
  payment_method?: PaymentMethod | null;
  mandate_status?: MandateStatus;
};

function mapSubscription(r: SubscriptionRow): DriverSubscription {
  return {
    plan: r.plan,
    amount: r.amount,
    status: r.status,
    autoRenew: r.auto_renew,
    startedAt: r.started_at,
    currentPeriodEnd: r.current_period_end,
    cancelledAt: r.cancelled_at,
    paymentMethod: r.payment_method ?? 'card',
    mandateStatus: r.mandate_status ?? null,
  };
}

// Whether the driver may use paid features (go online / receive rides), and why.
// 'subscription' = active paid plan; 'trial' = still inside the 24h post-approval
// free trial; 'none' = neither, so the app gates them behind the subscribe flow.
export type EntitlementSource = 'subscription' | 'trial' | 'none';

export type DriverEntitlement = {
  entitled: boolean;
  source: EntitlementSource;
  // When the free trial ends (ISO) — present whenever a trial was ever started,
  // even after it lapsed, so the UI can say "trial ended".
  trialEndsAt: string | null;
  // When the current paid period ends (ISO), or null if never subscribed.
  currentPeriodEnd: string | null;
};

type EntitlementRow = {
  entitled: boolean;
  source: EntitlementSource;
  trial_ends_at: string | null;
  current_period_end: string | null;
};

/**
 * The driver's access state, computed server-side (the DB clock is the source of
 * truth so a tampered device clock can't unlock access). Reads the subscription
 * first, then the trial window. Use this to gate "Go online" and drive the
 * trial-countdown / subscribe banner.
 */
export async function getDriverEntitlement(): Promise<DriverEntitlement> {
  const { data, error } = await supabase.rpc('driver_entitlement');
  if (error) throw error;
  const row = (Array.isArray(data) ? data[0] : data) as EntitlementRow | undefined;
  return {
    entitled: row?.entitled ?? false,
    source: row?.source ?? 'none',
    trialEndsAt: row?.trial_ends_at ?? null,
    currentPeriodEnd: row?.current_period_end ?? null,
  };
}

/** The signed-in driver's current subscription, or null if they've never subscribed. */
export async function getMySubscription(): Promise<DriverSubscription | null> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;

  const { data, error } = await supabase
    .from('driver_subscriptions')
    .select('*')
    .eq('driver_id', auth.user.id)
    .maybeSingle();
  if (error) throw error;
  return data ? mapSubscription(data as SubscriptionRow) : null;
}

export type CheckoutSession = {
  authorizationUrl: string;
  reference: string;
};

/**
 * Step 1 of subscribing/renewing/switching: start a Paystack checkout for the
 * chosen plan. Returns the URL to open in a browser plus the payment reference
 * to verify afterwards. The amount is priced server-side — never sent here.
 * `callbackUrl` is the app's deep link Paystack redirects to once paid.
 */
export async function initializeSubscription(
  plan: SubscriptionPlanId,
  callbackUrl: string,
  method: PaymentMethod = 'card'
): Promise<CheckoutSession> {
  const { data, error } = await supabase.functions.invoke('paystack', {
    body: { action: 'initialize', plan, callbackUrl, method },
  });
  if (error) throw await unwrapFunctionError(error);
  if (data?.error) throw new Error(data.error);
  return { authorizationUrl: data.authorizationUrl, reference: data.reference };
}

/**
 * Step 2: confirm the charge with Paystack and activate the subscription.
 * Returns the now-active subscription, or null if the payment didn't succeed
 * (e.g. the driver abandoned checkout). Safe to call even if the webhook has
 * already activated the sub — activation is idempotent on the backend.
 */
export async function verifySubscription(
  reference: string
): Promise<DriverSubscription | null> {
  const { data, error } = await supabase.functions.invoke('paystack', {
    body: { action: 'verify', reference },
  });
  if (error) throw await unwrapFunctionError(error);
  if (data?.error) throw new Error(data.error);
  return data.subscription ? mapSubscription(data.subscription as SubscriptionRow) : null;
}

/** Cancel the signed-in driver's subscription (access ends immediately). */
export async function cancelMySubscription(reason?: string): Promise<void> {
  const { error } = await supabase.rpc('cancel_my_subscription', { p_reason: reason ?? null });
  if (error) throw error;
}

/** The card SheDrives auto-renews from. Captured on the driver's first payment. */
export type SavedCard = {
  last4: string;
  brand: string;
  exp: string;
};

/**
 * The card token kept for auto-renewal, or null if none is saved yet (the
 * driver hasn't completed a paid checkout). We never store the raw card — only
 * Paystack's reusable token plus these display fields.
 */
export async function getSavedCard(): Promise<SavedCard | null> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;

  const { data, error } = await supabase
    .from('driver_subscriptions')
    .select('card_last4, card_brand, card_exp, paystack_authorization_code')
    .eq('driver_id', auth.user.id)
    .maybeSingle();
  if (error) throw error;
  if (!data || !data.paystack_authorization_code || !data.card_last4) return null;
  return {
    last4: data.card_last4 as string,
    brand: (data.card_brand as string) ?? 'card',
    exp: (data.card_exp as string) ?? '',
  };
}

/**
 * The instrument SheDrives auto-renews from — either a saved card or a Direct
 * Debit bank mandate — or null if none is set up yet. Captured on the driver's
 * first payment / mandate authorisation. We never store raw card or account
 * numbers, only Paystack's reusable token plus these display fields.
 */
export type PaymentInstrument =
  | { type: 'card'; last4: string; brand: string; exp: string }
  | { type: 'direct_debit'; accountLast4: string; bank: string; status: MandateStatus };

export async function getPaymentInstrument(): Promise<PaymentInstrument | null> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;

  const { data, error } = await supabase
    .from('driver_subscriptions')
    .select(
      'payment_method, mandate_status, paystack_authorization_code, card_last4, card_brand, card_exp, dd_account_last4, dd_bank'
    )
    .eq('driver_id', auth.user.id)
    .maybeSingle();
  if (error) throw error;
  if (!data || !data.paystack_authorization_code) return null;

  if (data.payment_method === 'direct_debit') {
    if (!data.dd_account_last4) return null;
    return {
      type: 'direct_debit',
      accountLast4: data.dd_account_last4 as string,
      bank: (data.dd_bank as string) ?? 'Bank account',
      status: (data.mandate_status as MandateStatus) ?? 'active',
    };
  }

  if (!data.card_last4) return null;
  return {
    type: 'card',
    last4: data.card_last4 as string,
    brand: (data.card_brand as string) ?? 'card',
    exp: (data.card_exp as string) ?? '',
  };
}

export type SubscriptionPaymentStatus = 'pending' | 'completed' | 'failed' | 'abandoned';

export type SubscriptionPayment = {
  id: string;
  plan: SubscriptionPlanId;
  amount: number;
  status: SubscriptionPaymentStatus;
  paidAt: string;
};

type PaymentRow = {
  id: string;
  plan: SubscriptionPlanId;
  amount: number;
  status: SubscriptionPaymentStatus;
  paid_at: string;
};

/** The signed-in driver's subscription payments, newest first (billing history). */
export async function listSubscriptionPayments(): Promise<SubscriptionPayment[]> {
  const { data, error } = await supabase
    .from('subscription_payments')
    .select('id, plan, amount, status, paid_at')
    .order('paid_at', { ascending: false });
  if (error) throw error;
  return ((data ?? []) as PaymentRow[]).map((r) => ({
    id: r.id,
    plan: r.plan,
    amount: r.amount,
    status: r.status,
    paidAt: r.paid_at,
  }));
}
