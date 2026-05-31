import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TextField } from '@shedrives/ui/components/auth/text-field';
import { TabsHeader } from '@/components/shared/tabs-header';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { USER_PROFILE } from '@/data/profile';

type FormState = {
  name: string;
  phone: string;
  email: string;
  address: string;
  nin: string;
  kinName: string;
  kinPhone: string;
  kinRelationship: string;
};

const INITIAL_FORM: FormState = {
  name: USER_PROFILE.name,
  phone: USER_PROFILE.phone,
  email: USER_PROFILE.email,
  address: USER_PROFILE.address,
  nin: USER_PROFILE.nin,
  kinName: USER_PROFILE.nextOfKin.name,
  kinPhone: USER_PROFILE.nextOfKin.phone,
  kinRelationship: USER_PROFILE.nextOfKin.relationship,
};

export default function PersonalInfoScreen() {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [snapshot, setSnapshot] = useState<FormState>(INITIAL_FORM);
  const [editing, setEditing] = useState(false);

  const updateField = <K extends keyof FormState>(key: K) => (value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const startEdit = () => {
    setSnapshot(form);
    setEditing(true);
  };

  const cancelEdit = () => {
    setForm(snapshot);
    setEditing(false);
  };

  const handleSave = () => {
    setSnapshot(form);
    setEditing(false);
  };

  const HeaderRight = editing ? (
    <Pressable onPress={cancelEdit} hitSlop={10} style={styles.headerAction}>
      <Text style={styles.headerCancel}>Cancel</Text>
    </Pressable>
  ) : (
    <Pressable onPress={startEdit} hitSlop={10} style={styles.headerAction}>
      <Ionicons name="create-outline" size={16} color={Colors.primary} />
      <Text style={styles.headerEdit}>Edit</Text>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar style="light" />
      <TabsHeader
        title="Personal Information"
        showBack
        onBack={() => router.back()}
        rightSlot={HeaderRight}
      />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <Text style={styles.intro}>
            {editing
              ? 'Update the details below. We use them to verify your account and reach your next of kin in case of an emergency.'
              : 'Tap Edit to update your account details and next of kin.'}
          </Text>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Account details</Text>
            <TextField
              label="Full name"
              value={form.name}
              onChangeText={updateField('name')}
              autoCapitalize="words"
              editable={editing}
            />
            <TextField
              label="Phone number"
              value={form.phone}
              onChangeText={updateField('phone')}
              keyboardType="phone-pad"
              editable={editing}
            />
            <TextField
              label="Email address"
              value={form.email}
              onChangeText={updateField('email')}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              editable={editing}
            />
            <TextField
              label="Home address"
              value={form.address}
              onChangeText={updateField('address')}
              multiline
              style={styles.multiline}
              editable={editing}
            />
            <TextField
              label="National Identification Number (NIN)"
              value={form.nin}
              onChangeText={updateField('nin')}
              keyboardType="number-pad"
              maxLength={11}
              editable={editing}
            />
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Next of kin</Text>
            <TextField
              label="Full name"
              value={form.kinName}
              onChangeText={updateField('kinName')}
              autoCapitalize="words"
              editable={editing}
            />
            <TextField
              label="Phone number"
              value={form.kinPhone}
              onChangeText={updateField('kinPhone')}
              keyboardType="phone-pad"
              editable={editing}
            />
            <TextField
              label="Relationship"
              value={form.kinRelationship}
              onChangeText={updateField('kinRelationship')}
              autoCapitalize="words"
              placeholder="e.g. Sister, Mother, Friend"
              editable={editing}
            />
          </View>
        </ScrollView>

        {editing ? (
          <View style={styles.footer}>
            <PrimaryButton label="Save changes" onPress={handleSave} />
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  flex: {
    flex: 1,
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
  section: {
    gap: Spacing.md,
  },
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: Colors.primary,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  multiline: {
    minHeight: 64,
    textAlignVertical: 'top',
    paddingTop: 12,
  },
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: '#f3e6ed',
    backgroundColor: Colors.white,
  },
  headerAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.pill,
  },
  headerEdit: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.primary,
  },
  headerCancel: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.mutedText,
  },
});
