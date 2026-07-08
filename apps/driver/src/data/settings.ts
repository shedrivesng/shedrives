import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

export type SettingToggle = {
  id: string;
  icon: IoniconName;
  title: string;
  subtitle: string;
  defaultValue: boolean;
};

export const notificationToggles: SettingToggle[] = [
  {
    id: 'push',
    icon: 'notifications-outline',
    title: 'Push notifications',
    subtitle: 'Ride requests, earnings, and alerts',
    defaultValue: true,
  },
  {
    id: 'email',
    icon: 'mail-outline',
    title: 'Email updates',
    subtitle: 'Get occasional emails and news from us',
    defaultValue: true,
  },
];

export const preferenceToggles: SettingToggle[] = [
  {
    id: 'sounds',
    icon: 'volume-medium-outline',
    title: 'App sounds',
    subtitle: 'Play sounds for ride requests and alerts',
    defaultValue: true,
  },
];
