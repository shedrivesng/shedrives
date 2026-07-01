import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { deleteMyAccount } from '@shedrives/api';
import { DeleteAccountSection } from '@shedrives/ui/components/shared/delete-account-section';
import { TabsHeader } from '@/components/shared/tabs-header';
import { Colors, Fonts, Radius, Shadows, Spacing } from '@shedrives/ui/constants/theme';
import { SETTING_TOGGLES, type SettingToggle } from '@/data/profile';
import { authenticate, isBiometricAvailable } from '@/lib/biometric';
import { useSettings, type SettingId } from '@/lib/settings';

type ToggleRowProps = {
  item: SettingToggle;
  value: boolean;
  onValueChange: (next: boolean) => void;
};

function ToggleRow({ item, value, onValueChange }: ToggleRowProps) {
  return (
    <View style={styles.row}>
      <View style={styles.iconCircle}>
        <Ionicons name={item.icon} size={20} color={Colors.primary} />
      </View>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{item.title}</Text>
        <Text style={styles.rowSubtitle}>{item.subtitle}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: Colors.inactiveDot, true: Colors.primary }}
        thumbColor={Colors.white}
        ios_backgroundColor={Colors.inactiveDot}
      />
    </View>
  );
}

export default function SettingsScreen() {
  const { values, update } = useSettings();

  const handleToggle = async (id: SettingId, next: boolean) => {
    // Biometric login is a real device feature: before enabling, confirm the
    // device supports it AND the user can pass the prompt right now.
    if (id === 'biometric' && next) {
      if (!(await isBiometricAvailable())) {
        Alert.alert(
          'Biometrics unavailable',
          'Set up Face ID or a fingerprint on your device first, then try again.',
        );
        return;
      }
      if (!(await authenticate('Confirm to enable biometric login'))) return;
    }
    update(id, next);
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar style="dark" />
      <TabsHeader
        title="Settings"
        showBack
        showSos={false}
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        <Text style={styles.intro}>
          Manage how SheDrives notifies you and keeps your account secure.
        </Text>

        {/* Language / i18n is deferred - it needs a full translation system.
            Re-enable the Preferences section + LinkRow once that's built. */}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notifications & security</Text>
          <View style={styles.list}>
            {SETTING_TOGGLES.map((toggle) => {
              const id = toggle.id as SettingId;
              return (
                <ToggleRow
                  key={toggle.id}
                  item={toggle}
                  value={values[id]}
                  onValueChange={(next) => handleToggle(id, next)}
                />
              );
            })}
          </View>
        </View>

        <DeleteAccountSection
          onDelete={async () => {
            await deleteMyAccount();
            router.replace('/onboarding');
          }}
        />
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
  section: {
    gap: Spacing.md,
  },
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: Colors.darkGray,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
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
    backgroundColor: Colors.pillBackground,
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
    color: Colors.black,
  },
  rowSubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
  },
});
