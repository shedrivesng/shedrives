import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LegalDocsList, type LegalListEntry } from '@shedrives/ui/components/shared/legal-docs';
import { privacyPolicy } from '@shedrives/ui/data/privacy';
import { Colors } from '@shedrives/ui/constants/theme';

import { TabsHeader } from '@/components/shared/tabs-header';
import { riderTerms } from '@/data/terms';

const LEGAL_DOCS: LegalListEntry[] = [
  {
    id: 'terms',
    icon: 'document-text-outline',
    title: 'Terms & Conditions',
    subtitle: 'The rules for using SheDrives',
    doc: riderTerms,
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
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar style="dark" />
      <TabsHeader title="Legal" showBack showSos={false} onBack={() => router.back()} />
      <LegalDocsList entries={LEGAL_DOCS} intro="Read our legal documents below." />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
});
