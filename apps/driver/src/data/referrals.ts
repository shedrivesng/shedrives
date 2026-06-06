// Mock referral / invite-bonus data. No backend yet, so the referral code and
// referred-driver list live here. Empty the `referred` array to preview the
// empty state on the Refer Drivers screen.

export type ReferralStatus = 'subscribed' | 'pending';

export type ReferredDriver = {
  id: string;
  name: string;
  // 'subscribed' counts toward the bonus; 'pending' = signed up, not yet subscribed.
  status: ReferralStatus;
  joinedLabel: string;
};

export const referralProgram = {
  // The driver's unique invite code.
  code: 'MARY3K9',
  // Total reward once the requirement is met.
  bonusAmount: 10000,
  // How many referred drivers must subscribe for the bonus to unlock.
  required: 3,
  // Shareable invite link (mock).
  inviteLink: 'https://shedrives.ng/drive?ref=MARY3K9',
};

export const referredDrivers: ReferredDriver[] = [
  { id: 'r1', name: 'Funke A.', status: 'subscribed', joinedLabel: 'Joined Jun 1' },
  { id: 'r2', name: 'Halima S.', status: 'pending', joinedLabel: 'Joined Jun 3' },
];

export function subscribedCount(list: ReferredDriver[] = referredDrivers): number {
  return list.filter((r) => r.status === 'subscribed').length;
}

export function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}
