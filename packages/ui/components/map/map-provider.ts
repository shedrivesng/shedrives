import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';
import { PROVIDER_DEFAULT, PROVIDER_GOOGLE } from 'react-native-maps';

// Every map in both apps renders Google tiles — the platform default on iOS is
// Apple Maps, whose Nigeria POI coverage is far too sparse. The one exception:
// Expo Go on iOS doesn't bundle the Google Maps SDK, and forcing the Google
// provider there crashes the map, so it alone falls back to Apple Maps.
// (Android Expo Go can't render react-native-maps at all since SDK 53 — use a
// development build: `npx expo run:android`.)
const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

export const MAP_PROVIDER =
  Platform.OS === 'ios' && isExpoGo ? PROVIDER_DEFAULT : PROVIDER_GOOGLE;
