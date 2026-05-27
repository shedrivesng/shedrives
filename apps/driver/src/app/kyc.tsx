import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@shedrives/ui/components/auth/app-header';
import { TextField } from '@shedrives/ui/components/auth/text-field';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';

import { ImageUpload } from '@/components/auth/image-upload';

function SectionTitle({ title, caption }: { title: string; caption?: string }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {caption ? <Text style={styles.sectionCaption}>{caption}</Text> : null}
    </View>
  );
}

export default function KycStepTwo() {
  const [nin, setNin] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [licensePhoto, setLicensePhoto] = useState<string | null>(null);
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [color, setColor] = useState('');
  const [plate, setPlate] = useState('');
  const [guarantorName, setGuarantorName] = useState('');
  const [guarantorPhone, setGuarantorPhone] = useState('');

  const canSubmit =
    nin.trim().length === 11 &&
    licenseNumber.trim().length >= 4 &&
    make.trim().length >= 2 &&
    model.trim().length >= 1 &&
    plate.trim().length >= 3 &&
    guarantorName.trim().length >= 2 &&
    guarantorPhone.replace(/\D/g, '').length >= 10;

  const submittedRef = useRef(false);
  const handleSubmit = () => {
    if (!canSubmit || submittedRef.current) return;
    submittedRef.current = true;
    // Mock submit — no backend yet. Land on the driver dashboard.
    router.replace('/home');
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <AppHeader showBack onBack={() => router.back()} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.headingBlock}>
            <Text style={styles.title}>Verify your identity</Text>
            <Text style={styles.subtitle}>
              We use these details to keep SheDrives safe. Vehicle documents can be added later in
              Settings.
            </Text>
          </View>

          <SectionTitle title="Identity" />
          <TextField
            label="National Identification Number (NIN)"
            value={nin}
            onChangeText={(t) => setNin(t.replace(/\D/g, '').slice(0, 11))}
            placeholder="11-digit NIN"
            keyboardType="number-pad"
            maxLength={11}
          />

          <SectionTitle title="Driver's license" />
          <TextField
            label="License number"
            value={licenseNumber}
            onChangeText={setLicenseNumber}
            placeholder="e.g. ABC123456"
            autoCapitalize="characters"
          />
          <ImageUpload
            variant="document"
            label="License photo"
            hint="Upload a clear photo of your license"
            value={licensePhoto}
            onChange={setLicensePhoto}
          />

          <SectionTitle title="Vehicle" caption="The car you'll drive with." />
          <TextField label="Make" value={make} onChangeText={setMake} placeholder="Toyota" autoCapitalize="words" />
          <TextField label="Model" value={model} onChangeText={setModel} placeholder="Corolla" autoCapitalize="words" />
          <View style={styles.row}>
            <View style={styles.rowItem}>
              <TextField
                label="Year"
                value={year}
                onChangeText={(t) => setYear(t.replace(/\D/g, '').slice(0, 4))}
                placeholder="2020"
                keyboardType="number-pad"
                maxLength={4}
              />
            </View>
            <View style={styles.rowItem}>
              <TextField label="Color" value={color} onChangeText={setColor} placeholder="Silver" autoCapitalize="words" />
            </View>
          </View>
          <TextField
            label="Plate number"
            value={plate}
            onChangeText={setPlate}
            placeholder="ABC-123-XY"
            autoCapitalize="characters"
          />

          <SectionTitle title="Guarantor" caption="A trusted contact for vetting." />
          <TextField
            label="Guarantor name"
            value={guarantorName}
            onChangeText={setGuarantorName}
            placeholder="Full name"
            autoCapitalize="words"
          />
          <TextField
            label="Guarantor phone"
            value={guarantorPhone}
            onChangeText={setGuarantorPhone}
            placeholder="080 0000 0000"
            keyboardType="phone-pad"
          />
        </ScrollView>

        <View style={styles.footer}>
          <PrimaryButton label="Finish & submit" onPress={handleSubmit} disabled={!canSubmit} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.authBackground,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xl,
    gap: Spacing.lg,
  },
  headingBlock: {
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 24,
    lineHeight: 30,
    color: Colors.black,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.mutedText,
  },
  section: {
    gap: 2,
    marginTop: Spacing.sm,
  },
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.black,
  },
  sectionCaption: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  rowItem: {
    flex: 1,
  },
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.md,
    paddingTop: Spacing.md,
  },
});
