import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TabsHeader } from '@/components/shared/tabs-header';
import { Colors, Fonts, Radius, Shadows, Spacing } from '@shedrives/ui/constants/theme';
import { LANGUAGES, type Language } from '@/data/profile';
import { useAnimatedPress } from '@shedrives/ui/hooks/use-animated-press';

type LanguageRowProps = {
  language: Language;
  selected: boolean;
  onPress: () => void;
};

function LanguageRow({ language, selected, onPress }: LanguageRowProps) {
  const press = useAnimatedPress(0.98);

  return (
    <Animated.View style={press.style}>
      <Pressable
        onPress={onPress}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        style={[styles.row, selected && styles.rowSelected]}>
        <View style={styles.rowText}>
          <Text style={styles.rowName}>{language.name}</Text>
          <Text style={styles.rowSubtitle}>{language.region}</Text>
        </View>
        {selected ? (
          <View style={styles.checkCircle}>
            <Ionicons name="checkmark" size={16} color={Colors.white} />
          </View>
        ) : (
          <View style={styles.emptyCircle} />
        )}
      </Pressable>
    </Animated.View>
  );
}

export default function LanguageScreen() {
  const [selectedCode, setSelectedCode] = useState<string>(LANGUAGES[0].code);

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar style="dark" />
      <TabsHeader
        title="Language"
        showBack
        showSos={false}
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        <Text style={styles.intro}>
          Choose the language you'd like to use across the SheDrives app. More languages coming
          soon.
        </Text>

        <View style={styles.list}>
          {LANGUAGES.map((language) => (
            <LanguageRow
              key={language.code}
              language={language}
              selected={selectedCode === language.code}
              onPress={() => setSelectedCode(language.code)}
            />
          ))}
        </View>
      </ScrollView>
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
    paddingBottom: Spacing.xxl,
    gap: Spacing.xl,
  },
  intro: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
    lineHeight: 20,
  },
  list: {
    gap: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.lg,
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    ...Shadows.card,
  },
  rowSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.pillBackground,
  },
  rowText: {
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
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.inactiveDot,
  },
});
