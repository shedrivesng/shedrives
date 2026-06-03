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
    icon: 'wallet-outline',
    title: 'Earnings',
    subtitle: 'View profits and payout account',
    route: '/payment',
  },
  {
    id: 'trip-history',
    icon: 'time-outline',
    title: 'Trip History',
    subtitle: 'View rides and trips',
    route: '/trip-history',
  },
   {
    id: 'scehduled-rides',
    icon: 'timer-outline',
    title: 'Scheduled Rides',
    subtitle: 'Driving stats and app preferences',
    route: '/scheduled-rides',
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
    icon: 'call-outline',
    title: 'Get Help',
    subtitle: 'Get in touch with us',
    route: '/contact-support',
  },
  {
    id: 'terms',
    icon: 'document-text-outline',
    title: 'Legal',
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
