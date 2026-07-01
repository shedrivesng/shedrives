import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Colors } from '@shedrives/ui/constants/theme';

// Transient landing for the Google OAuth deep link (shedrivesdriver://auth-callback).
// WebBrowser.openAuthSessionAsync normally captures the redirect and hands the
// code back to the login screen, but on Android the deep link can also reach the
// router for a split second. Having this route renders a branded spinner instead
// of the "Unmatched Route" not-found screen; the login handler finishes the code
// exchange and navigates away.
export default function AuthCallbackScreen() {
  return (
    <View style={styles.root}>
      <ActivityIndicator size="large" color={Colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
  },
});
