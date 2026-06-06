import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LegalDocsList, type LegalListEntry } from '@shedrives/ui/components/shared/legal-docs';
import { privacyPolicy } from '@shedrives/ui/data/privacy';
import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';

import { driverTerms } from '@/data/terms';

const LEGAL_DOCS: LegalListEntry[] = [
  {
    id: 'terms',
    icon: 'document-text-outline',
    title: 'Terms & Conditions',
    subtitle: 'The rules for using SheDrives',
    doc: driverTerms,
  },
  {
    id: 'privacy',
    icon: 'shield-checkmark-outline',
    title: 'Privacy Policy',
    subtitle: 'How we handle your data',
    doc: privacyPolicy,
  },
];

export default function LegalScreen() {
  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <SafeAreaView edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} hitSlop={12} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={24} color={Colors.black} />
          </Pressable>
          <Text style={styles.headerTitle}>Legal</Text>
          <View style={styles.backBtn} />
        </View>
      </SafeAreaView>

      <LegalDocsList entries={LEGAL_DOCS} intro="Read our legal documents below." />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  backBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 18,
    color: Colors.black,
  },
});
