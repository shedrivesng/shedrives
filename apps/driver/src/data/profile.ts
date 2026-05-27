import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

export const driverProfile = {
  name: 'Mary Okafor',
  tier: 'GOLD TIER',
  verified: true,
  stats: {
    totalRides: 128,
    impact: 'Safe',
  },
};

export type ProfileMenuEntry = {
  id: string;
  icon: IoniconName;
  title: string;
  subtitle: string;
};

export const profileMenu: ProfileMenuEntry[] = [
  {
    id: 'personal',
    icon: 'person-outline',
    title: 'Personal Information',
    subtitle: 'Manage your account details',
  },
  {
    id: 'language',
    icon: 'globe-outline',
    title: 'Language',
    subtitle: 'English (United Kingdom)',
  },
  {
    id: 'settings',
    icon: 'settings-outline',
    title: 'Settings',
    subtitle: 'Notifications and App Preferences',
  },
  {
    id: 'support',
    icon: 'headset-outline',
    title: 'Contact Support',
    subtitle: 'Get in touch with us',
  },
  {
    id: 'privacy',
    icon: 'shield-checkmark-outline',
    title: 'Privacy Policy',
    subtitle: 'Know how we protect your data',
  },
];
