import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  createTrustedContact,
  createTrustedContacts,
  deleteTrustedContact,
  listTrustedContacts,
} from '@shedrives/api';
import { EmptyState } from '@shedrives/ui/components/ui/empty-state';
import { ImportContactsSheet } from '@shedrives/ui/components/shared/import-contacts-sheet';
import { TextField } from '@shedrives/ui/components/auth/text-field';
import { TabsHeader } from '@/components/shared/tabs-header';
import { OutlineButton } from '@shedrives/ui/components/ui/outline-button';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Shadows, Spacing } from '@shedrives/ui/constants/theme';
import { usePullRefresh } from '@shedrives/ui/lib/use-pull-refresh';
import {
  getTrustedContacts,
  setTrustedContacts,
  type TrustedContact,
} from '@shedrives/ui/lib/trusted-contacts';

const MAX_CONTACTS = 5;
const digitsOnly = (phone: string) => phone.replace(/[^\d]/g, '');

export default function TrustedContactsScreen() {
  // Seed from the cache (may already be warm from the tabs layout), then refresh.
  const [contacts, setContacts] = useState<TrustedContact[]>(() => [...getTrustedContacts()]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftPhone, setDraftPhone] = useState('');

  const atLimit = contacts.length >= MAX_CONTACTS;

  const canSave = draftName.trim().length >= 2 && draftPhone.trim().length >= 7;

  // Keep both local state and the shared SOS cache in sync.
  const sync = (next: TrustedContact[]) => {
    setContacts(next);
    setTrustedContacts(next);
  };

  const load = useCallback(async () => {
    try {
      const rows = await listTrustedContacts();
      sync(
        rows.map((r) => ({
          id: r.id,
          name: r.name,
          phone: r.phone,
          relationship: r.relationship,
        })),
      );
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load your contacts.');
    }
  }, []);

  useEffect(() => {
    let active = true;
    load().finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [load]);

  const { refreshing, onRefresh } = usePullRefresh(load);

  const closeModal = () => {
    setModalOpen(false);
    setDraftName('');
    setDraftPhone('');
  };

  const handleAdd = async () => {
    if (!canSave || saving) return;
    setSaving(true);
    setError(null);
    try {
      const created = await createTrustedContact({
        name: draftName.trim(),
        phone: draftPhone.trim(),
      });
      sync([
        ...contacts,
        { id: created.id, name: created.name, phone: created.phone, relationship: created.relationship },
      ]);
      closeModal();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add this contact. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (id: string) => {
    const previous = contacts;
    sync(contacts.filter((c) => c.id !== id));
    try {
      await deleteTrustedContact(id);
    } catch (e) {
      sync(previous);
      setError(e instanceof Error ? e.message : 'Could not remove this contact.');
    }
  };

  // Bulk-add contacts picked from the phonebook, skipping any number already saved.
  const handleImport = async (picked: { name: string; phone: string }[]) => {
    const existing = new Set(contacts.map((c) => digitsOnly(c.phone)));
    const fresh = picked.filter((p) => !existing.has(digitsOnly(p.phone)));
    if (fresh.length === 0) return;
    setError(null);
    try {
      const created = await createTrustedContacts(fresh);
      sync([
        ...contacts,
        ...created.map((c) => ({
          id: c.id,
          name: c.name,
          phone: c.phone,
          relationship: c.relationship,
        })),
      ]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not import those contacts. Please try again.');
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar style="dark" />
      <TabsHeader
        title="Trusted Contacts"
        showBack
        showSos={false}
        onBack={() => router.back()}
      />

      {loading ? (
        <View style={styles.centerFill}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : error ? (
        <EmptyState icon="cloud-offline-outline" title="Couldn’t load contacts" body={error} />
      ) : contacts.length === 0 ? (
        <EmptyState
          icon="shield-checkmark-outline"
          title="No trusted contacts yet"
          body="Add someone you trust to alert if you ever feel unsafe on a ride."
          actionLabel="Add a contact"
          actionIcon="add"
          onAction={() => setModalOpen(true)}
          secondaryLabel="Import from contacts"
          // secondaryIcon="people-outline"
          onSecondary={() => setImportOpen(true)}
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
          }>
          <Text style={styles.intro}>
            Add up to 5 people who can be alerted in an emergency. They will receive your live trip
            when you tap SOS.
          </Text>
          <View style={styles.list}>
            {contacts.map((contact) => (
              <View key={contact.id} style={styles.row}>
                <View style={styles.avatar}>
                  <Ionicons name="person" size={20} color={Colors.iconMuted} />
                </View>
                <View style={styles.rowText}>
                  <Text style={styles.rowName}>{contact.name}</Text>
                  <Text style={styles.rowSubtitle}>
                    {contact.relationship ? `${contact.relationship} · ${contact.phone}` : contact.phone}
                  </Text>
                </View>
                <Pressable
                  onPress={() => handleRemove(contact.id)}
                  hitSlop={8}
                  style={styles.removeButton}>
                  <Ionicons name="trash-outline" size={18} color={Colors.danger} />
                </Pressable>
              </View>
            ))}
          </View>
        </ScrollView>
      )}

      {/* Only when there's already a list — an empty list has its own CTA. */}
      {contacts.length > 0 ? (
        <View style={styles.footer}>
          <OutlineButton
            label="Import from contacts"
            fullWidth
            disabled={atLimit}
            onPress={() => setImportOpen(true)}
          />
          <PrimaryButton
            label="Add Trusted Contact"
            onPress={() => setModalOpen(true)}
            disabled={atLimit}
          />
        </View>
      ) : null}

      <ImportContactsSheet
        visible={importOpen}
        onClose={() => setImportOpen(false)}
        onImport={handleImport}
        remaining={Math.max(0, MAX_CONTACTS - contacts.length)}
      />

      <Modal
        visible={modalOpen}
        animationType="slide"
        transparent
        onRequestClose={closeModal}>
        <View style={styles.modalBackdrop}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalKeyboardWrap}>
            <View style={styles.modalCard}>
              <View style={styles.modalHandle} />
              <Text style={styles.modalTitle}>Add Trusted Contact</Text>
              <Text style={styles.modalSubtitle}>
                We'll alert them if you ever need help during a ride.
              </Text>

              <View style={styles.modalForm}>
                <TextField
                  label="Full name"
                  value={draftName}
                  onChangeText={setDraftName}
                  placeholder="e.g. Adaeze Chinda"
                  autoCapitalize="words"
                />
                <TextField
                  label="Phone number"
                  value={draftPhone}
                  onChangeText={setDraftPhone}
                  placeholder="+234 802 000 0000"
                  keyboardType="phone-pad"
                />
              </View>

              <View style={styles.modalActions}>
                <OutlineButton label="Cancel" onPress={closeModal} fullWidth />
                <View style={styles.modalSaveWrap}>
                  <PrimaryButton
                    label={saving ? 'Saving…' : 'Save'}
                    onPress={handleAdd}
                    disabled={!canSave || saving}
                  />
                </View>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  centerFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xl,
    gap: Spacing.xl,
  },
  intro: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
    lineHeight: 20,
  },
  errorText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.danger,
  },
  loadingBox: {
    paddingVertical: Spacing.xxl,
    alignItems: 'center',
  },
  empty: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
    gap: Spacing.sm,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  emptyTitle: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.black,
  },
  emptyBody: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
    textAlign: 'center',
  },
  list: {
    gap: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    ...Shadows.card,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.lightGray,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowName: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.black,
  },
  rowSubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
  },
  removeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
    gap: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.cardBorder,
    backgroundColor: Colors.white,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalKeyboardWrap: {
    width: '100%',
  },
  modalCard: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.inactiveDot,
    alignSelf: 'center',
    marginBottom: Spacing.sm,
  },
  modalTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 20,
    color: Colors.black,
  },
  modalSubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
    lineHeight: 20,
  },
  modalForm: {
    gap: Spacing.md,
    paddingTop: Spacing.sm,
  },
  modalActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingTop: Spacing.md,
  },
  modalSaveWrap: {
    flex: 1,
  },
});
