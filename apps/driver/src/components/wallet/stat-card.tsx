import { StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  icon: React.ReactNode;
  label: string;
  value: string;
};

export function StatCard({ icon, label, value }: Props) {
  return (
    <View style={styles.card}>
      {icon}
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  label: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
  },
  value: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.black,
  },
});
