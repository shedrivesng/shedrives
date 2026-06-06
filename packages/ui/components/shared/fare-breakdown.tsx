import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '../../constants/theme';

export type FareLine = {
  label: string;
  amount: number;
  // 'traffic' lines are highlighted so riders/drivers can see exactly how much
  // traffic added to the fare.
  tone?: 'normal' | 'traffic';
};

type Props = {
  lines: FareLine[];
  total: number;
  // Short plain-language explanation of how the fare is calculated.
  note?: string;
};

const DEFAULT_NOTE =
  'Fares are time-based, so heavy traffic adds to your trip time and fare. Any amount added by traffic is shown above.';

function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}

// Transparent fare breakdown shared by rider and driver — itemises the fare and
// calls out the portion added by traffic.
export function FareBreakdown({ lines, total, note }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Fare breakdown</Text>

      {lines.map((line) => {
        const isTraffic = line.tone === 'traffic';
        return (
          <View key={line.label} style={styles.row}>
            <View style={styles.labelWrap}>
              {isTraffic ? (
                <Ionicons name="car-outline" size={14} color={Colors.primary} />
              ) : null}
              <Text style={[styles.label, isTraffic && styles.trafficLabel]}>{line.label}</Text>
            </View>
            <Text style={[styles.amount, isTraffic && styles.trafficLabel]}>
              {isTraffic && line.amount > 0 ? '+' : ''}
              {formatNaira(line.amount)}
            </Text>
          </View>
        );
      })}

      <View style={styles.divider} />
      <View style={styles.row}>
        <Text style={styles.totalLabel}>Total</Text>
        <Text style={styles.totalAmount}>{formatNaira(total)}</Text>
      </View>

      <View style={styles.noteRow}>
        <Ionicons name="information-circle-outline" size={15} color={Colors.mutedText} />
        <Text style={styles.noteText}>{note ?? DEFAULT_NOTE}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.sm,
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: '#f0e6eb',
    backgroundColor: Colors.white,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: Colors.primary,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  labelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  label: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
  },
  trafficLabel: {
    fontFamily: Fonts.bold,
    color: Colors.primary,
  },
  amount: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.lightGray,
    marginVertical: 2,
  },
  totalLabel: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  totalAmount: {
    fontFamily: Fonts.extraBold,
    fontSize: 18,
    color: Colors.primary,
  },
  noteRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: Spacing.xs,
  },
  noteText: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 17,
    color: Colors.mutedText,
  },
});
