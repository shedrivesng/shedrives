import type { Ionicons } from '@expo/vector-icons';

export const USER_PROFILE = {
  name: 'Esther Chinda',
  phone: '+234 803 123 4567',
  email: 'esther.chinda@example.com',
  emailVerified: false,
  photoUri: null as string | null,
  address: '14B Aba Road, GRA Phase 2, Port Harcourt',
  nin: '12345678901',
  nextOfKin: {
    name: 'Adaeze Chinda',
    phone: '+234 802 987 6543',
    relationship: 'Sister',
  },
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
  route: string;
};

export const PROFILE_MENU: MenuEntry[] = [
  {
    id: 'personal-info',
    icon: 'person-outline',
    title: 'Personal Information',
    subtitle: 'Manage your account details',
    route: '/profile/personal-info',
  },
  {
    id: 'scheduled-rides',
    icon: 'calendar-outline',
    title: 'Scheduled Rides',
    subtitle: 'View and manage upcoming rides',
    route: '/profile/scheduled-rides',
  },
  {
    id: 'trusted-contacts',
    icon: 'shield-checkmark-outline',
    title: 'Trusted Contacts (Safety)',
    subtitle: 'Your emergency safety circle',
    route: '/profile/trusted-contacts',
  },
  {
    id: 'saved-places',
    icon: 'location-outline',
    title: 'Saved Places',
    subtitle: 'Home, Work, and Favorites',
    route: '/profile/saved-places',
  },
  {
    id: 'settings',
    icon: 'settings-outline',
    title: 'Settings',
    subtitle: 'Language, notifications, and preferences',
    route: '/profile/settings',
  },
  {
    id: 'support',
    icon: 'help-circle-outline',
    title: 'Help & Support',
    subtitle: 'FAQs, contact us, and live chat',
    route: '/profile/support',
  },
  {
    id: 'legal',
    icon: 'document-text-outline',
    title: 'Legal',
    subtitle: 'Terms, privacy & more',
    route: '/profile/legal',
  },
];

export type TrustedContact = {
  id: string;
  name: string;
  phone: string;
};

export const TRUSTED_CONTACTS_SEED: TrustedContact[] = [
  { id: '1', name: 'Adaeze Chinda', phone: '+234 802 987 6543' },
  { id: '2', name: 'Mom', phone: '+234 803 111 2233' },
];

export type SavedPlace = {
  id: string;
  label: string;
  address: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
};

export const SAVED_PLACES_SEED: SavedPlace[] = [
  {
    id: '1',
    label: 'Home',
    address: '14B Aba Road, GRA Phase 2, Port Harcourt',
    icon: 'home-outline',
  },
  {
    id: '2',
    label: 'Work',
    address: '5 Trans Amadi Industrial Layout, Port Harcourt',
    icon: 'briefcase-outline',
  },
  {
    id: '3',
    label: 'Gym',
    address: '21 Stadium Road, Rumuomasi, Port Harcourt',
    icon: 'barbell-outline',
  },
];

export type Language = {
  code: string;
  name: string;
  region: string;
};

export const LANGUAGES: Language[] = [
  { code: 'en-GB', name: 'English', region: 'United Kingdom' },
  { code: 'en-US', name: 'English', region: 'United States' },
];

export type SettingToggle = {
  id: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  subtitle: string;
  defaultValue: boolean;
};

export const SETTING_TOGGLES: SettingToggle[] = [
  {
    id: 'push',
    icon: 'notifications-outline',
    title: 'Push notifications',
    subtitle: 'Ride updates, promos, and alerts',
    defaultValue: true,
  },
  {
    id: 'sms',
    icon: 'chatbox-ellipses-outline',
    title: 'Ride updates by SMS',
    subtitle: 'Get text messages when your ride changes',
    defaultValue: true,
  },
  {
    id: 'biometric',
    icon: 'finger-print-outline',
    title: 'Biometric login',
    subtitle: 'Use Face ID or fingerprint to unlock',
    defaultValue: false,
  },
  {
    id: 'sounds',
    icon: 'volume-medium-outline',
    title: 'App sounds',
    subtitle: 'Play sounds for taps and alerts',
    defaultValue: true,
  },
];

export type FaqItem = {
  id: string;
  question: string;
  answer: string;
};

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'safety',
    question: 'How does SheDrives keep me safe?',
    answer:
      'Every driver on SheDrives is a verified woman who has passed our background, ID, and vehicle checks. You can share your live trip with trusted contacts and tap the SOS button at any time to alert our safety team.',
  },
  {
    id: 'payment',
    question: 'What payment methods are accepted?',
    answer:
      'You can pay with your SheDrives Wallet, debit/credit cards, or bank transfer. Cash is not accepted on rides.',
  },
  {
    id: 'cancel',
    question: 'Can I cancel a ride?',
    answer:
      'Yes — you can cancel before the driver arrives without a fee. Cancellation after pickup may incur a small charge to compensate your driver.',
  },
  {
    id: 'driver-issue',
    question: 'What if I have a problem with my driver?',
    answer:
      'Open the Help Center after the ride and select "Report an issue", or chat with our 24/7 safety team. We take every report seriously.',
  },
];
