import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

export const driverProfile = {
  name: 'Mary Okafor',
  email: 'mary.okafor@example.com',
  emailVerified: false,
  phone: '+234 803 555 0142',
  address: '12 Rumuola Road, GRA Phase 2, Port Harcourt',
  photoUri: null as string | null,
  tier: 'GOLD TIER',
  verified: true,
  stats: {
    totalRides: 128,
    impact: '4.5',
  },
};

export type ProfileMenuEntry = {
  id: string;
  icon: IoniconName;
  title: string;
  subtitle: string;
  route?: string;
};

export const profileMenu: ProfileMenuEntry[] = [
  {
    id: 'personal',
    icon: 'person-outline',
    title: 'Personal Information',
    subtitle: 'Manage your account details',
    route: '/personal-info',
  },
  {
    id: 'payment',
    icon: 'cash-outline',
    title: 'Payment',
    subtitle: 'View profits and payout account',
    route: '/payment',
  },
  {
    id: 'subscription',
    icon: 'card',
    title: 'Subscriptions',
    subtitle: 'Manage monthly or yearly plan',
    route: '/subscriptions',
  },
  {
    id: 'settings',
    icon: 'settings-outline',
    title: 'Settings',
    subtitle: 'Driving stats and app preferences',
    route: '/settings',
  },
  {
    id: 'support',
    icon: 'headset-outline',
    title: 'Contact Support',
    subtitle: 'Get in touch with us',
    route: '/contact-support',
  },
  {
    id: 'terms',
    icon: 'document-text-outline',
    title: 'Terms & Conditions',
    subtitle: 'Read our terms of service',
    route: '/terms',
  },
  // {
  //   id: 'privacy',
  //   icon: 'shield-checkmark-outline',
  //   title: 'Privacy Policy',
  //   subtitle: 'Know how we protect your data',
  // },
];
