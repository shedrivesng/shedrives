import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '../../constants/theme';

type Props = {
  // App-supplied: should delete the account and navigate away. Throwing surfaces
  // the error in the modal.
  onDelete: () => Promise<void>;
};

// Danger "Delete account" row + a confirmation modal. Reused by both apps.
export function DeleteAccountSection({ onDelete }: Props) {
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    if (deleting) return;
    setOpen(false);
    setError(null);
  };

  const confirm = async () => {
    setDeleting(true);
    setError(null);
    try {
      await onDelete();
      // Navigation happens inside onDelete; nothing else to do here.
    } catch (e) {
      setDeleting(false);
      setError(e instanceof Error ? e.message : 'Could not delete your account. Please try again.');
    }
  };

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Danger zone</Text>
      <Pressable style={styles.row} onPress={() => setOpen(true)}>
        <View style={styles.iconCircle}>
          <Ionicons name="trash-outline" size={20} color={Colors.danger} />
        </View>
        <View style={styles.rowText}>
          <Text style={styles.rowTitle}>Delete account</Text>
          <Text style={styles.rowSubtitle}>Permanently remove your account and data</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={Colors.mutedText} />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
        <View style={styles.backdrop}>
          <View style={styles.card}>
            <View style={styles.warnCircle}>
              <Ionicons name="warning-outline" size={28} color={Colors.danger} />
            </View>
            <Text style={styles.title}>Delete your account?</Text>
            <Text style={styles.body}>
              This permanently deletes your profile and personal data. This action can&apos;t be
              undone.
            </Text>

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <View style={styles.actions}>
              <Pressable style={[styles.btn, styles.cancelBtn]} onPress={close} disabled={deleting}>
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.btn, styles.deleteBtn, deleting && styles.btnDisabled]}
                onPress={confirm}
                disabled={deleting}>
                <Text style={styles.deleteText}>{deleting ? 'Deleting…' : 'Delete'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.md,
  },
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: Colors.danger,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#f6dad9',
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fdeceb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.danger,
  },
  rowSubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  card: {
    width: '100%',
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  warnCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#fdeceb',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 19,
    color: Colors.black,
    textAlign: 'center',
  },
  body: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.mutedText,
    textAlign: 'center',
  },
  error: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.danger,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.md,
    width: '100%',
  },
  btn: {
    flex: 1,
    borderRadius: Radius.pill,
    paddingVertical: 14,
    alignItems: 'center',
  },
  cancelBtn: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
  },
  cancelText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.darkGray,
  },
  deleteBtn: {
    backgroundColor: Colors.danger,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  deleteText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.white,
  },
});
