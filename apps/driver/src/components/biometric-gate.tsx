// Wraps the authenticated driver app area. If "Sign in with Face ID" is enabled
// in Settings, the user must pass Face ID / fingerprint to view content — on
// launch and again after the app returns from the background.
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';

import { authenticate } from '@/lib/biometric';
import { isBiometricEnabled } from '@/lib/settings-store';

export function BiometricGate({ children }: { children: React.ReactNode }) {
  // null = still deciding; true = locked; false = unlocked.
  const [locked, setLocked] = useState<boolean | null>(null);
  const [authing, setAuthing] = useState(false);
  const enabledRef = useRef(false);

  const tryUnlock = async () => {
    if (authing) return;
    setAuthing(true);
    try {
      if (await authenticate('Unlock SheDrives')) setLocked(false);
    } finally {
      setAuthing(false);
    }
  };

  // Initial check on mount.
  useEffect(() => {
    let active = true;
    (async () => {
      const enabled = await isBiometricEnabled();
      enabledRef.current = enabled;
      if (!active) return;
      if (!enabled) {
        setLocked(false);
        return;
      }
      setLocked(true);
      void tryUnlock();
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-lock when the app leaves the foreground; re-prompt when it returns.
  useEffect(() => {
    const sub = AppState.addEventListener('change', async (state) => {
      if (state === 'background') {
        if (enabledRef.current) setLocked(true);
      } else if (state === 'active') {
        // Refresh the pref in case it was just toggled in Settings.
        const enabled = await isBiometricEnabled();
        enabledRef.current = enabled;
        if (!enabled) {
          setLocked(false);
        } else {
          setLocked((cur) => {
            if (cur) void tryUnlock();
            return cur;
          });
        }
      }
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (locked === null) return null; // brief: avoid flashing content before the check
  if (locked) {
    return (
      <View style={styles.lock}>
        <View style={styles.iconCircle}>
          <Ionicons name="lock-closed" size={36} color={Colors.primary} />
        </View>
        <Text style={styles.title}>SheDrives is locked</Text>
        <Text style={styles.subtitle}>Unlock with Face ID or your fingerprint to continue.</Text>
        <View style={styles.button}>
          <PrimaryButton label={authing ? 'Unlocking…' : 'Unlock'} onPress={tryUnlock} disabled={authing} />
        </View>
      </View>
    );
  }
  return <>{children}</>;
}

const styles = StyleSheet.create({
  lock: {
    flex: 1,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xxl,
    gap: Spacing.md,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 22,
    color: Colors.black,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.mutedText,
    textAlign: 'center',
  },
  button: {
    alignSelf: 'stretch',
    marginTop: Spacing.lg,
  },
});
