// Plan catalogue shown on the Subscription tab. These are display values only —
// the server (subscription_plan_amount) is the price authority, so a tampered
// client can never subscribe at the wrong amount. The driver's CURRENT
// subscription comes from the backend (getMySubscription), not here.
export type SubscriptionInterval = 'daily' | 'weekly' | 'monthly';

export type SubscriptionPlan = {
  id: 'daily' | 'weekly' | 'monthly';
  name: string;
  /** Bare plan word for the active-plan card, e.g. "Weekly" (vs "Weekly Pass") */
  shortName: string;
  price: number;
  interval: SubscriptionInterval;
  /** Length of one billing period in days — drives the days-left progress bar */
  periodDays: number;
  /** Rate suffix shown next to the amount, e.g. "/ wk" */
  rateSuffix: string;
  /** Human-readable duration shown as a badge, e.g. "24 Hours", "7 Days" */
  durationLabel: string;
  /** One-liner shown below the price */
  tagline: string;
  popular?: boolean;
  bestValue?: boolean;
  features: string[];
};

export const plans: SubscriptionPlan[] = [
  {
    id: 'daily',
    name: 'Daily Pass',
    shortName: 'Daily',
    price: 5000,
    interval: 'daily',
    periodDays: 1,
    rateSuffix: '/ day',
    durationLabel: '24 Hours',
    tagline: 'Perfect for occasional drivers.',
    features: [
      'Unlimited ride requests',
      'Keep 100% of your earnings',
      'Subscription expires after 24 hours',
    ],
  },
  {
    id: 'weekly',
    name: 'Weekly Pass',
    shortName: 'Weekly',
    price: 25000,
    interval: 'weekly',
    periodDays: 7,
    rateSuffix: '/ wk',
    durationLabel: '7 Days',
    tagline: 'Best balance of flexibility and value.',
    popular: true,
    features: [
      'Unlimited ride requests',
      'Keep 100% of your earnings',
      'Priority ride matching',
      'Faster support response',
    ],
  },
  {
    id: 'monthly',
    name: 'Monthly Pass',
    shortName: 'Monthly',
    price: 90000,
    interval: 'monthly',
    periodDays: 30,
    rateSuffix: '/ mo',
    durationLabel: '30 Days',
    tagline: 'Maximum savings for full-time drivers.',
    bestValue: true,
    features: [
      'Unlimited ride requests',
      'Keep 100% of your earnings',
      'Highest ride priority',
      'Premium Driver Badge',
      'VIP support',
    ],
  },
];
