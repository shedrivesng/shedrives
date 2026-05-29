import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Fonts, Spacing } from '../../constants/theme';
import { PrimaryButton } from '../ui/primary-button';
import { LegalDocumentView, type LegalDocument } from './legal-document';

type Props = {
  doc: LegalDocument;
  accepted: boolean;
  onToggle: (next: boolean) => void;
};

// Checkbox + "I accept the Terms and Conditions" link.
// Tapping the link opens a standalone modal showing the T&C; close button at top.
export function TermsAcceptance({ doc, accepted, onToggle }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <View>
      <Pressable style={styles.row} onPress={() => onToggle(!accepted)}>
        <View style={[styles.box, accepted && styles.boxChecked]}>
          {accepted ? <Ionicons name="checkmark" size={14} color={Colors.white} /> : null}
        </View>
        <Text style={styles.text}>
          I accept the{' '}
          <Text style={styles.link} onPress={() => setOpen(true)}>
            Terms and Conditions
          </Text>
        </Text>
      </Pressable>

      <Modal
        visible={open}
        animationType="slide"
        onRequestClose={() => setOpen(false)}>
        <SafeAreaView style={styles.modalRoot} edges={['top', 'bottom']}>
          <View style={styles.modalHeader}>
            <Pressable onPress={() => setOpen(false)} hitSlop={8} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={Colors.black} />
            </Pressable>
          </View>
          <ScrollView
            contentContainerStyle={styles.modalScroll}
            showsVerticalScrollIndicator={false}>
            <LegalDocumentView doc={doc} />
          </ScrollView>
          <View style={styles.modalFooter}>
            <PrimaryButton label="Okay" onPress={() => setOpen(false)} />
          </View>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: Colors.inputBorder,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxChecked: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  text: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.darkGray,
  },
  link: {
    fontFamily: Fonts.semiBold,
    color: Colors.primary,
    textDecorationLine: 'underline',
  },
  modalRoot: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    marginTop: 20,
  },
  closeBtn: {
    padding: Spacing.xs,
  },
  modalScroll: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xl,
  },
  modalFooter: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: '#f0e6eb',
  },
});
