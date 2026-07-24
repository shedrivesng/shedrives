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
  nin: '23456789012',
  nextOfKin: {
    name: 'Ngozi Okafor',
    phone: '+234 803 555 0199',
    relationship: 'Sister',
  },
  tier: 'GOLD TIER',
  verified: true,
  // Account verification state shown on the sidebar. Will later come from a
  // user-database field; 'under-review' until checks (incl. face scan) clear.
  verificationStatus: 'under-review' as 'under-review' | 'verified',
  // Ride tier this driver is assigned to (SheGo / SheComfort / SheElite),
  // decided by SheDrives' vehicle inspection. Backend-driven later.
  rideType: 'SheComfort' as 'SheGo' | 'SheComfort' | 'SheElite',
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
  // {
  //   id: 'personal',
  //   icon: 'person-outline',
  //   title: 'Personal Information',
  //   subtitle: 'Manage your account details',
  //   route: '/personal-info',
  // },
  {
    id: 'payment',
    icon: 'wallet-outline',
    title: 'Earnings',
    subtitle: 'View profits and payout account',
    route: '/payment',
  },
  {
    id: 'vehicle',
    icon: 'car-sport-outline',
    title: 'My Vehicle',
    subtitle: 'Your registered vehicle details',
    route: '/my-vehicle',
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
    id: 'trusted-contacts',
    icon: 'shield-checkmark-outline',
    title: 'Trusted Contacts',
    subtitle: 'People alerted when you tap SOS',
    route: '/trusted-contacts',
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
    id: 'legal',
    icon: 'document-text-outline',
    title: 'Legal',
    subtitle: 'Terms, privacy & more',
    route: '/legal',
  },
];
