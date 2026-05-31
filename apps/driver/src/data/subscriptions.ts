export type SubscriptionInterval = 'weekly' | 'monthly';

export type SubscriptionPlan = {
  id: 'weekly' | 'monthly';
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
    id: 'weekly',
    name: 'Weekly',
    price: 20000,
    interval: 'weekly',
    features: [
      'Min 40 rides / week',
      'Max 100 rides / week',
      'Access to all ride requests',
      'Real-time navigation support',
      '24/7 driver support',
    ],
  },
  {
    id: 'monthly',
    name: 'Monthly',
    price: 75000,
    interval: 'monthly',
    popular: true,
    features: [
      'Min 160 rides / month',
      'Max 450 rides / month',
      'Everything in Weekly',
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
