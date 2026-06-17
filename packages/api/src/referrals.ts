// Driver referrals ("Invite & earn"). Referrals are driver-only (migration
// 0020): a driver shares their code; another driver who signs up with it is
// linked via profiles.referred_by. We expose the caller's own code + the list
// of drivers they've referred (with each one's inspector-approval status).
import { supabase } from './client';

export type ReferredDriver = {
  id: string;
  fullName: string;
  // The referred driver's own verification (inspector) status.
  verificationStatus: 'under_review' | 'verified' | 'rejected';
  // Whether they've subscribed to a plan (counts toward the bonus).
  subscribed: boolean;
  createdAt: string;
};

export type MyReferral = {
  code: string;
  inviteLink: string;
};

/** The signed-in driver's own referral code + shareable invite link. */
export async function getMyReferral(): Promise<MyReferral | null> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('Not signed in.');

  const { data, error } = await supabase
    .from('profiles')
    .select('referral_code')
    .eq('id', auth.user.id)
    .single();
  if (error) throw error;

  const code = (data?.referral_code as string | null) ?? null;
  if (!code) return null;
  return { code, inviteLink: `https://shedrives.ng/drive?ref=${code}` };
}

type ReferralRow = {
  id: string;
  full_name: string | null;
  verification_status: string;
  subscription_status: string;
  created_at: string;
};

export type ReferralBonus = {
  id: string;
  amount: number;
  // 'earned' = recorded, awaiting the super admin's manual payout; 'paid' = done.
  status: 'earned' | 'paid';
  createdAt: string;
  paidAt: string | null;
};

type BonusRow = {
  id: string;
  amount: number;
  status: string;
  created_at: string;
  paid_at: string | null;
};

const toBonus = (r: BonusRow): ReferralBonus => ({
  id: r.id,
  amount: r.amount,
  status: (r.status as ReferralBonus['status']) ?? 'earned',
  createdAt: r.created_at,
  paidAt: r.paid_at,
});

/** The signed-in driver's referral bonus, or null if they haven't claimed one. */
export async function getReferralBonus(): Promise<ReferralBonus | null> {
  const { data, error } = await supabase
    .from('referral_bonuses')
    .select('id, amount, status, created_at, paid_at')
    .maybeSingle();
  if (error) throw error;
  return data ? toBonus(data as BonusRow) : null;
}

/**
 * Claim the referral bonus. Eligibility (enough subscribed referrals) and the
 * amount are enforced server-side; this records an 'earned' row that the super
 * admin sees in their payout queue. Idempotent — returns the existing bonus if
 * already claimed.
 */
export async function claimReferralBonus(): Promise<ReferralBonus> {
  const { data, error } = await supabase.rpc('claim_referral_bonus');
  if (error) throw error;
  return toBonus(data as BonusRow);
}

/** Drivers the signed-in driver has referred, newest first. */
export async function listMyReferrals(): Promise<ReferredDriver[]> {
  // SECURITY DEFINER RPC (migration 0020) — returns only safe columns, scoped
  // to auth.uid(), so we don't open a broad SELECT policy on profiles.
  const { data, error } = await supabase.rpc('list_my_referrals');
  if (error) throw error;
  return ((data ?? []) as ReferralRow[]).map((r) => ({
    id: r.id,
    fullName: r.full_name ?? 'New driver',
    verificationStatus: (r.verification_status as ReferredDriver['verificationStatus']) ?? 'under_review',
    subscribed: r.subscription_status === 'active',
    createdAt: r.created_at,
  }));
}
