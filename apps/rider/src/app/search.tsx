import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { RecentPlaceItem } from '@/components/search/recent-place-item';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type RecentPlace = {
  id: string;
  name: string;
  address: string;
};

const INITIAL_RECENTS: RecentPlace[] = [
  { id: '1', name: 'Garden City Mall', address: 'Aba Road, Port Harcourt' },
  { id: '2', name: 'Port Harcourt Airport', address: 'Omagwa, Port Harcourt' },
  { id: '3', name: 'Pleasure Park', address: 'GRA Phase 2, Port Harcourt' },
  { id: '4', name: 'Genesis Restaurant', address: 'Aba Road, GRA, Port Harcourt' },
  { id: '5', name: 'Hotel Presidential', address: 'Aba Road, Port Harcourt' },
];

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const [recents, setRecents] = useState<RecentPlace[]>(INITIAL_RECENTS);

  const removeRecent = (id: string) => {
    setRecents((prev) => prev.filter((r) => r.id !== id));
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color={Colors.black} />
        </Pressable>
        <View style={styles.searchField}>
          <Ionicons name="search" size={18} color={Colors.primary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Where to?"
            placeholderTextColor={Colors.mutedText}
            style={styles.input}
            autoFocus
            returnKeyType="search"
          />
          {query.length > 0 ? (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={Colors.mutedText} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {recents.length > 0 ? (
          <>
            <Text style={styles.sectionLabel}>Recent</Text>
            {recents.map((place) => (
              <RecentPlaceItem
                key={place.id}
                name={place.name}
                address={place.address}
                onPress={() =>
                  router.replace({
                    pathname: '/booking',
                    params: { destLabel: place.name, destAddress: place.address },
                  } as Href)
                }
                onRemove={() => removeRecent(place.id)}
              />
            ))}
          </>
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No recent places yet.</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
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
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
  },
  backButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchField: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.md,
  },
  input: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.black,
    padding: 0,
  },
  scroll: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  sectionLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.mutedText,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
    paddingHorizontal: Spacing.sm,
  },
  emptyState: {
    paddingVertical: Spacing.xxxl,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
  },
});
