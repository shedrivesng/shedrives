import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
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
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { createSavedPlace, deleteSavedPlace, listSavedPlaces } from '@shedrives/api';
import { EmptyState } from '@shedrives/ui/components/ui/empty-state';
import { TextField } from '@shedrives/ui/components/auth/text-field';
import { TabsHeader } from '@/components/shared/tabs-header';
import { OutlineButton } from '@shedrives/ui/components/ui/outline-button';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Shadows, Spacing } from '@shedrives/ui/constants/theme';
import { usePullRefresh } from '@shedrives/ui/lib/use-pull-refresh';
import { resolvePlace, searchPlaces, type PlaceSuggestion } from '@/lib/location';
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
  // Address comes from LocationIQ autocomplete so we capture real coordinates.
  const [addrQuery, setAddrQuery] = useState('');
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [picked, setPicked] = useState<PlaceSuggestion | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const canSave = draftLabel.trim().length >= 2 && picked !== null;

  // Debounced address autocomplete. Skip while a suggestion is already chosen
  // (and still shown in the field).
  useEffect(() => {
    const q = addrQuery.trim();
    if (picked && picked.address === addrQuery) return;
    if (q.length < 3) {
      setSuggestions([]);
      setSearching(false);
      abortRef.current?.abort();
      return;
    }
    setSearching(true);
    const handle = setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const found = await searchPlaces(q, controller.signal);
        setSuggestions(found);
      } catch (e) {
        if ((e as Error)?.name !== 'AbortError') setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(handle);
  }, [addrQuery, picked]);

  // Load the user's saved places. The stored rows have no icon column, so we
  // derive the icon from the label here.
  const load = useCallback(async () => {
    try {
      const rows = await listSavedPlaces();
      setPlaces(rows.map((r) => ({ ...r, icon: pickIcon(r.label) })));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load your saved places.');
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
    setDraftLabel('');
    setAddrQuery('');
    setSuggestions([]);
    setPicked(null);
  };

  const pickSuggestion = async (s: PlaceSuggestion) => {
    // Google Autocomplete returns no coords — resolve them before saving.
    const resolved = await resolvePlace(s);
    setPicked(resolved);
    setAddrQuery(resolved.address);
    setSuggestions([]);
  };

  const handleAdd = async () => {
    if (!canSave || saving || !picked) return;
    const label = draftLabel.trim();
    setSaving(true);
    setError(null);
    try {
      const created = await createSavedPlace({
        label,
        address: picked.address,
        latitude: picked.latitude,
        longitude: picked.longitude,
      });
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

      {loading ? (
        <View style={styles.centerFill}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : error ? (
        <EmptyState icon="cloud-offline-outline" title="Couldn’t load places" body={error} />
      ) : places.length === 0 ? (
        <EmptyState
          icon="location-outline"
          title="No saved places yet"
          body="Add Home, Work, or anywhere you ride often."
          actionLabel="Add a place"
          actionIcon="add"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
          }>
          <Text style={styles.intro}>
            Save the places you visit often so you can book a ride in seconds.
          </Text>
          <View style={styles.list}>
            {places.map((place) => (
              <View key={place.id} style={styles.row}>
                <View style={styles.iconCircle}>
                  <Ionicons name={place.icon} size={20} color={Colors.iconMuted} />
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
        </ScrollView>
      )}

      {/* Only when there's already a list — an empty list has its own CTA. */}
      {places.length > 0 ? (
        <View style={styles.footer}>
          <PrimaryButton
            label="Add Saved Place"
            onPress={() => setModalOpen(true)}
          />
        </View>
      ) : null}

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

                <View>
                  <Text style={styles.fieldLabel}>Address</Text>
                  <View style={styles.addrField}>
                    <Ionicons name="search" size={18} color={Colors.primary} />
                    <TextInput
                      value={addrQuery}
                      onChangeText={(t) => {
                        setAddrQuery(t);
                        if (picked) setPicked(null); // typing again clears the pick
                      }}
                      placeholder="Search an address"
                      placeholderTextColor={Colors.mutedText}
                      style={styles.addrInput}
                    />
                    {searching ? <ActivityIndicator size="small" color={Colors.primary} /> : null}
                    {picked ? <Ionicons name="checkmark-circle" size={18} color={Colors.success} /> : null}
                  </View>

                  {suggestions.length > 0 ? (
                    <View style={styles.suggestionBox}>
                      <ScrollView keyboardShouldPersistTaps="handled" style={styles.suggestionScroll}>
                        {suggestions.map((s) => (
                          <Pressable
                            key={s.id}
                            style={styles.suggestionRow}
                            onPress={() => pickSuggestion(s)}>
                            <Ionicons name={s.icon} size={16} color={Colors.mutedText} />
                            <View style={styles.suggestionText}>
                              <Text style={styles.suggestionName} numberOfLines={1}>
                                {s.name}
                              </Text>
                              <Text style={styles.suggestionAddr} numberOfLines={1}>
                                {s.address}
                              </Text>
                            </View>
                          </Pressable>
                        ))}
                      </ScrollView>
                    </View>
                  ) : null}
                </View>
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
  iconCircle: {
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
  fieldLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
    marginBottom: Spacing.xs,
  },
  addrField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.md,
  },
  addrInput: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.black,
    padding: 0,
  },
  suggestionBox: {
    marginTop: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderRadius: Radius.md,
    overflow: 'hidden',
  },
  suggestionScroll: {
    maxHeight: 180,
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.cardBorder,
  },
  suggestionText: {
    flex: 1,
  },
  suggestionName: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
  suggestionAddr: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
    marginTop: 2,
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
