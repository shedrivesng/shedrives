import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

// Driving-quality stats shown on the settings sub-screen.
export const drivingStats = {
  ridesCompleted: 142,
  ridesCanceled: 8,
  rating: 4.98,
};

export type SettingToggle = {
  id: string;
  icon: IoniconName;
  title: string;
  subtitle: string;
  defaultValue: boolean;
};

export const accountToggles: SettingToggle[] = [
  {
    id: 'biometric',
    icon: 'finger-print-outline',
    title: 'Sign in with Face ID',
    subtitle: 'Use biometrics to unlock the app',
    defaultValue: false,
  },
];

export const notificationToggles: SettingToggle[] = [
  {
    id: 'push',
    icon: 'notifications-outline',
    title: 'Push notifications',
    subtitle: 'Ride requests, earnings, and alerts',
    defaultValue: true,
  },
  {
    id: 'sms',
    icon: 'chatbox-ellipses-outline',
    title: 'SMS updates',
    subtitle: 'Get text messages for key events',
    defaultValue: true,
  },
];

export const preferenceToggles: SettingToggle[] = [
  {
    id: 'sounds',
    icon: 'volume-medium-outline',
    title: 'App sounds',
    subtitle: 'Play sounds for taps and alerts',
    defaultValue: true,
  },
  {
    id: 'ride-updates',
    icon: 'megaphone-outline',
    title: 'Promos and offers',
    subtitle: 'Get notified about driver bonuses and incentives',
    defaultValue: false,
  },
];
