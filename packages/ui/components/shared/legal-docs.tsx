import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Fonts, Radius, Spacing } from '../../constants/theme';
import { LegalDocumentView, type LegalDocument } from './legal-document';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

export type LegalListEntry = {
  id: string;
  icon: IoniconName;
  title: string;
  subtitle: string;
  doc: LegalDocument;
};

type Props = {
  entries: LegalListEntry[];
  intro?: string;
};

// Shared legal hub: a tappable list of documents, each opening a 90%-height
// sheet to read. Used by both the rider and driver apps so the reading UI
// only ever needs to be updated in one place.
export function LegalDocsList({ entries, intro }: Props) {
  const [activeDoc, setActiveDoc] = useState<LegalDocument | null>(null);

  return (
    <>
      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        {intro ? <Text style={styles.intro}>{intro}</Text> : null}
        {entries.map((entry) => (
          <Pressable key={entry.id} style={styles.row} onPress={() => setActiveDoc(entry.doc)}>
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
    </>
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
            contentContainerStyle={[
              styles.sheetScroll,
              { paddingBottom: insets.bottom + Spacing.xl },
            ]}
            showsVerticalScrollIndicator={false}>
            {doc ? <LegalDocumentView doc={doc} /> : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
