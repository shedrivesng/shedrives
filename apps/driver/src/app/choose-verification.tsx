import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { startPhoneLogin, startPhoneSignUp } from '@shedrives/api';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';

export default function ChooseVerificationScreen() {
  const params = useLocalSearchParams<{
    phone: string;
    email?: string;
    city?: string;
    flow?: string;
    referralCode?: string;
  }>();
  const phone = params.phone ?? '';
  const [sending, setSending] = useState(false);

  // Send the OTP, then go to the code screen. Sign-up creates the driver account
  // on verify (role + email + city ride along as metadata); login only sends to
  // an existing number. (Both buttons send an SMS OTP for now — email-code
  // delivery isn't wired, so the labels are cosmetic.)
  const handleSelectMethod = async (method: 'sms' | 'whatsapp') => {
    if (sending) return;
    setSending(true);
    try {
      if (params.flow === 'login') {
        await startPhoneLogin(phone);
      } else {
        await startPhoneSignUp({
          phone,
          email: params.email,
          city: params.city,
          role: 'driver',
          referralCode: params.referralCode,
        });
      }
      router.push({ pathname: '/verify-otp', params: { ...params, method } });
    } catch (e) {
      Alert.alert('Could not send code', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SafeAreaView edges={['top']} style={styles.headerArea}>
        <View style={styles.customHeader}>
          <Text style={styles.headerTitle}>Register</Text>
          <Pressable onPress={() => router.back()} hitSlop={12} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={Colors.black} />
          </Pressable>
        </View>
      </SafeAreaView>

      <View style={styles.sheet}>
        <View style={styles.sheetHeader}>
          <Text style={styles.wordmark}>
            <Text style={styles.wordmarkPink}>SHE</Text>
            <Text style={styles.wordmarkBlack}>DRIVES</Text>
            <Text style={styles.wordmarkDriver}> Driver</Text>
          </Text>
        </View>

        <View style={styles.content}>
          <Text style={styles.title}>Choose the verification method</Text>
          <Text style={styles.subtitle}>
            Verification code will be sent to:{'\n'}
            <Text style={styles.phoneLink}>{phone}</Text>
          </Text>

          <View style={styles.methods}>
            <PrimaryButton
              label="Get code via SMS"
              onPress={() => handleSelectMethod('sms')}
              disabled={sending}
              leadingIcon={<Ionicons name="chatbubble-ellipses-outline" size={20} color={Colors.white} />}
            />
            <PrimaryButton
              label="Get code via Email"
              onPress={() => handleSelectMethod('whatsapp')}
              disabled={sending}
              leadingIcon={<Ionicons name="mail-outline" size={20} color={Colors.white} />}
            />
            {sending ? <ActivityIndicator color={Colors.primary} style={styles.sendingSpinner} /> : null}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.lightGray,
  },
  headerArea: {
    backgroundColor: Colors.lightGray,
  },
  customHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 56,
  },
  headerTitle: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.black,
  },
  closeBtn: {
    position: 'absolute',
    right: Spacing.xl,
  },
  sheet: {
    flex: 1,
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    overflow: 'hidden',
  },
  sheetHeader: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  wordmark: {
    fontFamily: Fonts.extraBold,
    fontSize: 22,
  },
  wordmarkPink: {
    color: Colors.primary,
  },
  wordmarkBlack: {
    color: Colors.black,
  },
  wordmarkDriver: {
    color: Colors.mutedText,
    fontFamily: Fonts.medium,
    fontSize: 22,
    marginLeft: 5,
  },
  content: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xxl,
    alignItems: 'center',
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 24,
    color: Colors.black,
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.mutedText,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: Spacing.xxl,
  },
  phoneLink: {
    fontFamily: Fonts.bold,
    color: Colors.primary,
  },
  methods: {
    width: '100%',
    gap: Spacing.md,
  },
  sendingSpinner: {
    marginTop: Spacing.sm,
  },
});
