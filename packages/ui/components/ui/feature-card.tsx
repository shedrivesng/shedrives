import { StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '../../constants/theme';

type Props = {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  layout?: 'stacked' | 'row';
  style?: ViewStyle;
};

export function FeatureCard({ icon, title, subtitle, layout = 'stacked', style }: Props) {
  if (layout === 'row') {
    return (
      <View style={[styles.cardRow, style]}>
        <View style={styles.iconCircle}>{icon}</View>
        <View style={styles.rowText}>
          <Text style={styles.titleRow}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.cardStacked, style]}>
      <View style={styles.iconBox}>{icon}</View>
      <Text style={styles.titleStacked}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  cardStacked: {
    flex: 1,
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.md,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.md,
    padding: Spacing.lg,
    gap: Spacing.lg,
  },
  iconBox: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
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
  titleStacked: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
  titleRow: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
    lineHeight: 18,
  },
});
