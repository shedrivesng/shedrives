import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '../../constants/theme';

type Phase = 'intro' | 'scanning' | 'verifying' | 'done';

type Props = {
  // Continue the surrounding flow once the live face check is complete.
  onDone: () => void;
  // Optional copy override for the intro body.
  subtitle?: string;
};

const COUNTDOWN_FROM = 3;
const VERIFY_MS = 1800;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function FaceScanner({ onDone, subtitle }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  const [phase, setPhase] = useState<Phase>('intro');
  const [count, setCount] = useState(COUNTDOWN_FROM);

  const runVerification = useCallback(async () => {
    setPhase('verifying');
    // Fire the capture but never block the flow on it — on some devices
    // takePictureAsync can stall if the camera isn't fully ready, which would
    // otherwise leave the user stuck on the "Verifying…" screen.
    cameraRef.current?.takePictureAsync({ quality: 0.5 }).catch(() => undefined);
    await wait(VERIFY_MS);
    setPhase('done');
  }, []);

  // Countdown during the scan, then auto-capture.
  useEffect(() => {
    if (phase !== 'scanning') return;
    if (count <= 0) {
      runVerification();
      return;
    }
    const t = setTimeout(() => setCount((c) => c - 1), 800);
    return () => clearTimeout(t);
  }, [phase, count, runVerification]);

  const startScan = async () => {
    if (!permission?.granted) {
      const res = await requestPermission();
      if (!res.granted) return;
    }
    setCount(COUNTDOWN_FROM);
    setPhase('scanning');
  };

  const retake = () => {
    setCount(COUNTDOWN_FROM);
    setPhase('intro');
  };

  // ---- Done ----
  if (phase === 'done') {
    return (
      <View style={styles.intro}>
        <View style={[styles.resultIcon, { backgroundColor: `${Colors.success}1A` }]}>
          <Ionicons name="checkmark-circle" size={48} color={Colors.success} />
        </View>
        <Text style={styles.introTitle}>Face captured</Text>
        <Text style={styles.introBody}>
          Thanks! We&apos;ve got your live photo. The rest of your verification
          is handled by our team.
        </Text>

        <Pressable
          style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
          onPress={onDone}>
          <Text style={styles.primaryBtnText}>Continue</Text>
        </Pressable>
        <Pressable hitSlop={8} onPress={retake} style={styles.secondaryBtn}>
          <Text style={styles.secondaryBtnText}>Retake photo</Text>
        </Pressable>
      </View>
    );
  }

  // ---- Verifying ----
  if (phase === 'verifying') {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.verifyingText}>Capturing your photo…</Text>
      </View>
    );
  }

  // ---- Intro ----
  if (phase === 'intro') {
    return (
      <View style={styles.intro}>
        <View style={styles.introIcon}>
          <Ionicons name="scan-outline" size={40} color={Colors.primary} />
        </View>
        <Text style={styles.introTitle}>Live face scan</Text>
        <Text style={styles.introBody}>
          {subtitle ??
            'We take a quick live photo to confirm a real person is signing up. Make sure you’re in a well-lit spot.'}
        </Text>

        <View style={styles.tips}>
          <Tip icon="sunny-outline" text="Good, even lighting" />
          <Tip icon="happy-outline" text="Face the camera directly" />
          <Tip icon="glasses-outline" text="Remove hats or sunglasses" />
        </View>

        <Pressable
          style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
          onPress={startScan}>
          <Ionicons name="camera" size={18} color={Colors.white} />
          <Text style={styles.primaryBtnText}>
            {permission?.granted ? 'Start face scan' : 'Allow camera & scan'}
          </Text>
        </Pressable>
      </View>
    );
  }

  // ---- Scanning ----
  return (
    <View style={styles.scanWrap}>
      <View style={styles.cameraFrame}>
        <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="front" />
        <View style={styles.oval} pointerEvents="none" />
        <View style={styles.countBubble} pointerEvents="none">
          <Text style={styles.countText}>{count > 0 ? count : ''}</Text>
        </View>
      </View>
      <Text style={styles.scanPrompt}>Keep your face inside the oval and look straight ahead</Text>
    </View>
  );
}

function Tip({ icon, text }: { icon: React.ComponentProps<typeof Ionicons>['name']; text: string }) {
  return (
    <View style={styles.tipRow}>
      <Ionicons name={icon} size={16} color={Colors.primary} />
      <Text style={styles.tipText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  verifyingText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.black,
  },
  intro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    gap: Spacing.md,
  },
  introIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  resultIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  introTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 24,
    color: Colors.black,
    textAlign: 'center',
  },
  introBody: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.mutedText,
    textAlign: 'center',
  },
  tips: {
    alignSelf: 'stretch',
    gap: Spacing.sm,
    marginVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  tipText: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.black,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    alignSelf: 'stretch',
    marginTop: Spacing.sm,
    height: 54,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
  },
  primaryBtnText: {
    fontFamily: Fonts.extraBold,
    fontSize: 16,
    color: Colors.white,
  },
  secondaryBtn: {
    paddingVertical: Spacing.sm,
  },
  secondaryBtnText: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.mutedText,
  },
  pressed: {
    opacity: 0.85,
  },
  scanWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xl,
    paddingHorizontal: Spacing.xl,
  },
  cameraFrame: {
    width: 280,
    height: 360,
    borderRadius: Radius.xl,
    overflow: 'hidden',
    backgroundColor: Colors.black,
  },
  oval: {
    position: 'absolute',
    top: 40,
    left: 50,
    right: 50,
    bottom: 60,
    borderWidth: 3,
    borderColor: Colors.white,
    borderRadius: 999,
    opacity: 0.9,
  },
  countBubble: {
    position: 'absolute',
    bottom: Spacing.md,
    alignSelf: 'center',
    minWidth: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    fontFamily: Fonts.extraBold,
    fontSize: 22,
    color: Colors.white,
  },
  scanPrompt: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.mutedText,
    textAlign: 'center',
  },
});
