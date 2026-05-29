export type SubscriptionInterval = 'monthly' | 'yearly';

export type SubscriptionPlan = {
  id: 'monthly' | 'yearly';
  name: string;
  price: number;
  interval: SubscriptionInterval;
  monthlyEquivalent?: number;
  savingsLabel?: string;
  popular?: boolean;
  features: string[];
};

export const plans: SubscriptionPlan[] = [
  {
    id: 'monthly',
    name: 'Monthly',
    price: 20000,
    interval: 'monthly',
    features: [
      'Access to all ride requests',
      'Real-time navigation support',
      '24/7 driver support',
      'Cancel anytime',
    ],
  },
  {
    id: 'yearly',
    name: 'Yearly',
    price: 200000,
    interval: 'yearly',
    monthlyEquivalent: 16667,
    savingsLabel: 'Save ₦40,000 a year',
    popular: true,
    features: [
      'Everything in Monthly',
      'Save 17% annually',
      'Priority driver support',
      'Cancel anytime',
    ],
  },
];

export type SubscriptionStatus = 'active' | 'expired' | 'none';

// Flip status/planId here to demo other states.
export const currentSubscription = {
  status: 'active' as SubscriptionStatus,
  planId: 'monthly' as SubscriptionPlan['id'],
  nextRenewalDate: 'June 12, 2026',
  autoRenew: true,
};
