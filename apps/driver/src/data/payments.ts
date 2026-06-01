export type CardBrand = 'visa' | 'mastercard' | 'verve';

export type SavedCard = {
  id: string;
  brand: CardBrand;
  last4: string;
  expiry: string; // MM/YY
  nameOnCard: string;
  billingAddress: string;
};

export const initialSavedCards: SavedCard[] = [
  {
    id: 'card-1',
    brand: 'visa',
    last4: '4242',
    expiry: '08/27',
    nameOnCard: 'Mary Okafor',
    billingAddress: '12 Rumuola Road, Port Harcourt',
  },
];

export type BillingStatus = 'completed' | 'failed';

export type BillingEntry = {
  id: string;
  date: string; // ISO-ish display string
  amount: number;
  status: BillingStatus;
  plan: string;
};

export const billingHistory: BillingEntry[] = [
  {
    id: 'b1',
    date: '12 May 2026, 09:15',
    amount: 75000,
    status: 'completed',
    plan: 'Monthly Plan',
  },
  {
    id: 'b2',
    date: '12 Apr 2026, 09:15',
    amount: 75000,
    status: 'completed',
    plan: 'Monthly Plan',
  },
  {
    id: 'b3',
    date: '12 Mar 2026, 09:14',
    amount: 75000,
    status: 'failed',
    plan: 'Monthly Plan',
  },
];
