import type { Ionicons } from '@expo/vector-icons';

export const USER_PROFILE = {
  name: 'Esther Chinda',
  tier: 'GOLD TIER',
  verified: true,
  stats: {
    totalRides: 15,
    totalReviews: 2,
  },
};

export type MenuEntry = {
  id: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  subtitle: string;
};

export const PROFILE_MENU: MenuEntry[] = [
  {
    id: 'personal-info',
    icon: 'person-outline',
    title: 'Personal Information',
    subtitle: 'Manage your account details',
  },
  {
    id: 'trusted-contacts',
    icon: 'shield-checkmark-outline',
    title: 'Trusted Contacts (Safety)',
    subtitle: 'Your emergency safety circle',
  },
  {
    id: 'saved-places',
    icon: 'location-outline',
    title: 'Saved Places',
    subtitle: 'Home, Work, and Favorites',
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
];
