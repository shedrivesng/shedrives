import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  LegalDocumentView,
  type LegalDocument,
} from '@shedrives/ui/components/shared/legal-document';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import { driverPrivacy } from '@/data/privacy';
import { driverTerms } from '@/data/terms';

type LegalEntry = {
  id: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  subtitle: string;
  doc: LegalDocument;
};

const LEGAL_DOCS: LegalEntry[] = [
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
    doc: driverPrivacy,
  },
];

export default function LegalScreen() {
  const [activeDoc, setActiveDoc] = useState<LegalDocument | null>(null);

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

      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        <Text style={styles.intro}>Read our legal documents below.</Text>
        {LEGAL_DOCS.map((entry) => (
          <Pressable
            key={entry.id}
            style={styles.row}
            onPress={() => setActiveDoc(entry.doc)}>
            <View style={styles.rowIcon}>
              <Ionicons name={entry.icon} size={20} color={Colors.primary} />
            </View>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>{entry.title}</Text>
              <Text style={styles.rowSubtitle}>{entry.subtitle}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.mutedText} />
          </Pressable>
        ))}
      </ScrollView>

      <LegalSheet doc={activeDoc} onClose={() => setActiveDoc(null)} />
    </View>
  );
}

// Bottom sheet (90% height) that renders a legal document for reading.
function LegalSheet({ doc, onClose }: { doc: LegalDocument | null; onClose: () => void }) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={doc !== null} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.sheetOverlay}>
        <Pressable style={styles.sheetBackdrop} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>{doc?.title}</Text>
            <Pressable onPress={onClose} hitSlop={10} style={styles.sheetClose}>
              <Ionicons name="close" size={22} color={Colors.black} />
            </Pressable>
          </View>
          <ScrollView
            contentContainerStyle={[styles.sheetScroll, { paddingBottom: insets.bottom + Spacing.xl }]}
            showsVerticalScrollIndicator={false}>
            {doc ? <LegalDocumentView doc={doc} /> : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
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
  list: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    gap: Spacing.md,
  },
  intro: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
    marginBottom: Spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    padding: Spacing.lg,
  },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  rowSubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
  },
  // Sheet
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheetBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  sheet: {
    height: '90%',
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingTop: Spacing.sm,
  },
  sheetHandle: {
    width: 48,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.pillBackground,
    alignSelf: 'center',
    marginBottom: Spacing.sm,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.inputBorder,
  },
  sheetTitle: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.black,
  },
  sheetClose: {
    padding: 2,
  },
  sheetScroll: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
  },
});
