// Plan catalogue shown on the Subscription tab. These are display values only —
// the server (subscription_plan_amount, migration 0022) is the price authority,
// so a tampered client can never subscribe at the wrong amount. The driver's
// CURRENT subscription comes from the backend (getMySubscription), not here.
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
    price: 100, // TEMP test price (revert to 20000) — see subscription_plan_amount in DB
    interval: 'weekly',
    features: [
      'Access to all ride requests',
      'Real-time navigation support',
      '24/7 driver support',
    ],
  },
  {
    id: 'monthly',
    name: 'Monthly',
    price: 100, // TEMP test price (revert to 75000) — see subscription_plan_amount in DB
    interval: 'monthly',
    popular: true,
    features: [
      'Everything in Weekly',
      'Cancel anytime',
    ],
  },
];
