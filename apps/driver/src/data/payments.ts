export type CardBrand = 'visa' | 'mastercard' | 'verve';

export type SavedCard = {
  id: string;
  brand: CardBrand;
  last4: string;
  expiry: string; // MM/YY
  nameOnCard: string;
  billingAddress: string;
};

// Saved cards are still local/cosmetic — there's no payment gateway wired yet,
// so nothing is stored server-side. Billing history, by contrast, now comes from
// the real subscription_payments ledger (see listSubscriptionPayments).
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
