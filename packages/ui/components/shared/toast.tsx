import { Ionicons } from '@expo/vector-icons';
import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Fonts, Radius, Spacing } from '../../constants/theme';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];
type ToastTone = 'success' | 'error' | 'info';

type ToastOptions = {
  message: string;
  tone?: ToastTone;
  // How long the toast stays up before auto-dismissing, in ms.
  duration?: number;
  // Makes the toast actionable: tapping runs this (then dismisses) instead of
  // just closing. A chevron is shown to signal it's tappable.
  onPress?: () => void;
};

type ToastContextValue = { show: (opts: ToastOptions) => void };

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within a ToastProvider');
  return ctx;
}

const TONE: Record<ToastTone, { icon: IoniconName; color: string }> = {
  success: { icon: 'checkmark-circle', color: Colors.success },
  error: { icon: 'alert-circle', color: Colors.danger },
  info: { icon: 'information-circle', color: Colors.primary },
};

const HIDDEN_OFFSET = -140;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastOptions | null>(null);
  const translateY = useRef(new Animated.Value(HIDDEN_OFFSET)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hide = useCallback(() => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    Animated.parallel([
      Animated.timing(translateY, { toValue: HIDDEN_OFFSET, duration: 220, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start(({ finished }) => {
      if (finished) setToast(null);
    });
  }, [opacity, translateY]);

  const show = useCallback(
    (opts: ToastOptions) => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
      setToast(opts);
      translateY.setValue(HIDDEN_OFFSET);
      opacity.setValue(0);
      Animated.parallel([
        Animated.spring(translateY, { toValue: 0, useNativeDriver: true, friction: 9, tension: 80 }),
        Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
      ]).start();
      hideTimer.current = setTimeout(hide, opts.duration ?? 2800);
    },
    [hide, opacity, translateY]
  );

  const tone = TONE[toast?.tone ?? 'info'];

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      {toast ? (
        <Animated.View
          pointerEvents="box-none"
          style={[
            styles.wrap,
            { top: insets.top + Spacing.sm, opacity, transform: [{ translateY }] },
          ]}>
          <Pressable
            style={styles.toast}
            onPress={() => {
              if (toast.onPress) toast.onPress();
              hide();
            }}>
            <Ionicons name={tone.icon} size={20} color={tone.color} />
            <Text style={styles.text} numberOfLines={2}>
              {toast.message}
            </Text>
            {toast.onPress ? (
              <Ionicons name="chevron-forward" size={18} color={Colors.mutedText} />
            ) : null}
          </Pressable>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: Spacing.lg,
    right: Spacing.lg,
    alignItems: 'center',
    zIndex: 1000,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    maxWidth: '100%',
    backgroundColor: Colors.white,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  text: {
    flexShrink: 1,
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
});
