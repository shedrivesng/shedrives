import { View } from 'react-native';

import { Colors } from '@shedrives/ui/constants/theme';

// Transient initial route. The animated splash overlay (in _layout) sits on top
// and handles the session check + navigation, so this only needs to match the
// brand colour underneath while that runs.
export default function Index() {
  return <View style={{ flex: 1, backgroundColor: Colors.primary }} />;
}
