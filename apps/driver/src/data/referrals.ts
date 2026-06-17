// Referral / invite-bonus data, backed by Supabase (@shedrives/api `referrals`).
// A driver's code + the drivers they've referred come from the backend; the
// bonus rules below are business config. Each referee shows their inspector
// approval status, while the bonus unlocks on referees who SUBSCRIBE.
import {
  getMyReferral,
  listMyReferrals,
  getReferralBonus,
  claimReferralBonus,
  type ReferredDriver,
} from '@shedrives/api';

export { getMyReferral, listMyReferrals, getReferralBonus, claimReferralBonus };
export type { ReferredDriver, MyReferral, ReferralBonus } from '@shedrives/api';

// Invite-bonus rules (not backend-driven — business config).
export const referralProgram = {
  // Total reward once the requirement is met.
  bonusAmount: 10000,
  // How many referred drivers must SUBSCRIBE for the bonus to unlock.
  required: 3,
};

// The single status shown per referee. They move through the funnel:
// pending (under review) → approved (inspector verified) → subscribed (counts
// toward the bonus). Rejected drivers are shown as such.
export type ReferralDisplayStatus = 'subscribed' | 'approved' | 'pending' | 'rejected';

export function displayStatus(driver: ReferredDriver): ReferralDisplayStatus {
  if (driver.verificationStatus === 'rejected') return 'rejected';
  if (driver.subscribed) return 'subscribed';
  if (driver.verificationStatus === 'verified') return 'approved';
  return 'pending';
}

/** How many referred drivers have subscribed (counts toward the bonus). */
export function subscribedCount(list: ReferredDriver[]): number {
  return list.filter((d) => d.subscribed).length;
}

export function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}

/** "Joined Jun 1" from an ISO timestamp. */
export function formatJoined(iso: string): string {
  const d = new Date(iso);
  return `Joined ${d.toLocaleDateString('en-NG', { month: 'short', day: 'numeric' })}`;
}
