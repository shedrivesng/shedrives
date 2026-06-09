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

import { createSavedPlace, deleteSavedPlace, listSavedPlaces } from '@shedrives/api';
import { TextField } from '@shedrives/ui/components/auth/text-field';
import { TabsHeader } from '@/components/shared/tabs-header';
import { OutlineButton } from '@shedrives/ui/components/ui/outline-button';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { type SavedPlace } from '@/data/profile';

function pickIcon(label: string): SavedPlace['icon'] {
  const normalized = label.trim().toLowerCase();
  if (normalized === 'home') return 'home-outline';
  if (normalized === 'work' || normalized === 'office') return 'briefcase-outline';
  if (normalized === 'gym') return 'barbell-outline';
  if (normalized === 'school' || normalized === 'university') return 'school-outline';
  if (normalized.includes('church') || normalized.includes('mosque')) return 'business-outline';
  return 'bookmark-outline';
}

export default function SavedPlacesScreen() {
  const [places, setPlaces] = useState<SavedPlace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [draftLabel, setDraftLabel] = useState('');
  const [draftAddress, setDraftAddress] = useState('');

  const canSave = draftLabel.trim().length >= 2 && draftAddress.trim().length >= 4;

  // Load the user's saved places on mount. The stored rows have no icon column,
  // so we derive the icon from the label here.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const rows = await listSavedPlaces();
        if (active) setPlaces(rows.map((r) => ({ ...r, icon: pickIcon(r.label) })));
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'Failed to load your saved places.');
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
    setDraftLabel('');
    setDraftAddress('');
  };

  const handleAdd = async () => {
    if (!canSave || saving) return;
    const label = draftLabel.trim();
    setSaving(true);
    setError(null);
    try {
      const created = await createSavedPlace({ label, address: draftAddress.trim() });
      setPlaces((prev) => [...prev, { ...created, icon: pickIcon(created.label) }]);
      closeModal();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save this place. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (id: string) => {
    // Optimistic removal; restore the row if the delete fails.
    const previous = places;
    setPlaces((prev) => prev.filter((p) => p.id !== id));
    try {
      await deleteSavedPlace(id);
    } catch (e) {
      setPlaces(previous);
      setError(e instanceof Error ? e.message : 'Could not remove this place.');
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar style="dark" />
      <TabsHeader
        title="Saved Places"
        showBack
        showSos={false}
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        <Text style={styles.intro}>
          Save the places you visit often so you can book a ride in seconds.
        </Text>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : places.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="location-outline" size={28} color={Colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>No saved places yet</Text>
            <Text style={styles.emptyBody}>Add Home, Work, or anywhere you ride often.</Text>
          </View>
        ) : (
          <View style={styles.list}>
            {places.map((place) => (
              <View key={place.id} style={styles.row}>
                <View style={styles.iconCircle}>
                  <Ionicons name={place.icon} size={20} color={Colors.primary} />
                </View>
                <View style={styles.rowText}>
                  <Text style={styles.rowName}>{place.label}</Text>
                  <Text style={styles.rowSubtitle} numberOfLines={2}>
                    {place.address}
                  </Text>
                </View>
                <Pressable
                  onPress={() => handleRemove(place.id)}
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
          label="Add Saved Place"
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
              <Text style={styles.modalTitle}>Add Saved Place</Text>
              <Text style={styles.modalSubtitle}>
                Give your place a short label like "Home" or "Work".
              </Text>

              <View style={styles.modalForm}>
                <TextField
                  label="Label"
                  value={draftLabel}
                  onChangeText={setDraftLabel}
                  placeholder="e.g. Home"
                  autoCapitalize="words"
                />
                <TextField
                  label="Address"
                  value={draftAddress}
                  onChangeText={setDraftAddress}
                  placeholder="14B Aba Road, GRA Phase 2, Port Harcourt"
                  multiline
                  style={styles.multiline}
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
  iconCircle: {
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
  multiline: {
    minHeight: 64,
    textAlignVertical: 'top',
    paddingTop: 12,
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
