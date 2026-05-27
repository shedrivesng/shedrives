// Mock wallet data (no backend yet).
export function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export const walletSummary = {
  balance: 2450.85,
  ridesCompleted: 142,
  tipsEarned: 412.5,
  rating: 4.98,
};

export type PayoutType = 'bank' | 'instant';

export type Payout = {
  id: string;
  type: PayoutType;
  title: string;
  dateLabel: string;
  amount: number; // positive value; rendered as a debit (–)
  status: string;
};

export const payouts: Payout[] = [
  {
    id: '1',
    type: 'bank',
    title: 'Transfer to Bank',
    dateLabel: 'Jan 18, 2026 • 09:42 AM',
    amount: 1200,
    status: 'Completed',
  },
  {
    id: '2',
    type: 'instant',
    title: 'Instant Withdrawal',
    dateLabel: 'Feb 15, 2026 • 06:15 PM',
    amount: 450,
    status: 'Completed',
  },
  {
    id: '3',
    type: 'bank',
    title: 'Transfer to Bank',
    dateLabel: 'April 19, 2026 • 10:00 AM',
    amount: 800,
    status: 'Completed',
  },
];

export const bonus = {
  title: 'Earn ₦500 Extra',
  description:
    'Complete 10 more rides this weekend to unlock your "Empowered Shield" bonus payout.',
  ridesDone: 6,
  ridesTotal: 10,
};
