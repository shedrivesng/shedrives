// Driver subscriptions (migration 0022). Drivers pay SheDrives a weekly/monthly
// access fee. There's no payment gateway wired yet, so `subscribeToPlan` just
// calls the SECURITY DEFINER RPC that activates the sub and records a payment;
// the backend is the source of truth for active/inactive (the referral bonus
// reads profiles.subscription_status, which these RPCs keep in sync).
import { supabase } from './client';

export type SubscriptionPlanId = 'weekly' | 'monthly';
export type SubscriptionState = 'active' | 'cancelled' | 'expired';

export type DriverSubscription = {
  plan: SubscriptionPlanId;
  amount: number;
  status: SubscriptionState;
  autoRenew: boolean;
  startedAt: string;
  currentPeriodEnd: string;
  cancelledAt: string | null;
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

/** Subscribe, renew, or switch plan. Returns the resulting subscription. */
export async function subscribeToPlan(plan: SubscriptionPlanId): Promise<DriverSubscription> {
  const { data, error } = await supabase.rpc('subscribe_to_plan', { p_plan: plan });
  if (error) throw error;
  return mapSubscription(data as SubscriptionRow);
}

/** Cancel the signed-in driver's subscription (access ends immediately). */
export async function cancelMySubscription(reason?: string): Promise<void> {
  const { error } = await supabase.rpc('cancel_my_subscription', { p_reason: reason ?? null });
  if (error) throw error;
}

export type SubscriptionPayment = {
  id: string;
  plan: SubscriptionPlanId;
  amount: number;
  status: 'completed' | 'failed';
  paidAt: string;
};

type PaymentRow = {
  id: string;
  plan: SubscriptionPlanId;
  amount: number;
  status: 'completed' | 'failed';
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
