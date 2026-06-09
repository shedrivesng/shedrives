import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { createTrustedContact, deleteTrustedContact, listTrustedContacts } from '@shedrives/api';
import { TextField } from '@shedrives/ui/components/auth/text-field';
import { TabsHeader } from '@/components/shared/tabs-header';
import { OutlineButton } from '@shedrives/ui/components/ui/outline-button';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import {
  getTrustedContacts,
  setTrustedContacts,
  type TrustedContact,
} from '@shedrives/ui/lib/trusted-contacts';

export default function TrustedContactsScreen() {
  // Seed from the cache (may already be warm from the tabs layout), then refresh.
  const [contacts, setContacts] = useState<TrustedContact[]>(() => [...getTrustedContacts()]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftPhone, setDraftPhone] = useState('');

  const canSave = draftName.trim().length >= 2 && draftPhone.trim().length >= 7;

  // Keep both local state and the shared SOS cache in sync.
  const sync = (next: TrustedContact[]) => {
    setContacts(next);
    setTrustedContacts(next);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const rows = await listTrustedContacts();
        if (active) sync(rows.map((r) => ({ id: r.id, name: r.name, phone: r.phone })));
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'Failed to load your contacts.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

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
      sync([...contacts, { id: created.id, name: created.name, phone: created.phone }]);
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

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar style="dark" />
      <TabsHeader
        title="Trusted Contacts"
        showBack
        showSos={false}
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        <Text style={styles.intro}>
          Add up to 5 people who can be alerted in an emergency. They will receive your live trip
          when you tap SOS or share a ride.
        </Text>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : contacts.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="shield-checkmark-outline" size={28} color={Colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>No trusted contacts yet</Text>
            <Text style={styles.emptyBody}>
              Tap the button below to add someone you trust.
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {contacts.map((contact) => (
              <View key={contact.id} style={styles.row}>
                <View style={styles.avatar}>
                  <Ionicons name="person" size={20} color={Colors.primary} />
                </View>
                <View style={styles.rowText}>
                  <Text style={styles.rowName}>{contact.name}</Text>
                  <Text style={styles.rowSubtitle}>{contact.phone}</Text>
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
        )}
      </ScrollView>

      <View style={styles.footer}>
        <PrimaryButton
          label="Add Trusted Contact"
          onPress={() => setModalOpen(true)}
          trailingIcon={<Ionicons name="add" size={20} color={Colors.white} />}
        />
      </View>

      <Modal
        visible={modalOpen}
        animationType="slide"
        transparent
        onRequestClose={closeModal}>
        <View style={styles.modalBackdrop}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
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
    borderColor: '#f0e6eb',
  },
  avatar: {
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
    borderTopWidth: 1,
    borderTopColor: '#f3e6ed',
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
