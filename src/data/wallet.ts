import type { TransactionType } from '@/components/wallet/transaction-item';

export const WALLET_SUMMARY = {
  balanceNgn: 12850,
  monthlySavingsNgn: 4200,
  tier: 'Gold Tier',
};

export type PaymentMethod = {
  id: string;
  name: string;
  subtitle: string;
  isDefault?: boolean;
};

export const PAYMENT_METHODS: PaymentMethod[] = [
  {
    id: 'pm-opay',
    name: 'Opay ending in 4242',
    subtitle: 'Expires 09/26',
    isDefault: true,
  },
  {
    id: 'pm-apple',
    name: 'Apple Pay',
    subtitle: 'Instant, secure checkout',
  },
];

export type Transaction = {
  id: string;
  type: TransactionType;
  dateLabel: string;
  amountNgn: number;
  meta: string;
};

export const RECENT_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-1',
    type: 'ride',
    dateLabel: 'Apr 24, 2026 • 2:30 PM',
    amountNgn: -2450,
    meta: 'COMPLETED',
  },
  {
    id: 'tx-2',
    type: 'topup',
    dateLabel: 'Mar 22, 2026 • 11:15 AM',
    amountNgn: 10000,
    meta: 'VISA • 4242',
  },
  {
    id: 'tx-3',
    type: 'ride',
    dateLabel: 'Mar 21, 2026 • 11:45 PM',
    amountNgn: -3200,
    meta: 'COMPLETED',
  },
];
