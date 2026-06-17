import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  riderName: string;
  avatarUrl?: string | null;
  pickup: string;
  dropoff: string;
  price: string;
  statusLabel: string;
  onContinue: () => void;
};

// The driver's single in-flight ride, shown on the Requests tab while a ride is
// active so it's never lost by navigating away from chat.
export function ActiveRideCard({ riderName, avatarUrl, pickup, dropoff, price, statusLabel, onContinue }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.statusPill}>
          <View style={styles.dot} />
          <Text style={styles.statusText}>{statusLabel}</Text>
        </View>
        <Text style={styles.price}>{price}</Text>
      </View>

      <View style={styles.person}>
        {avatarUrl ? (
          <Image source={{ uri: avatarUrl }} style={styles.avatar} contentFit="cover" />
        ) : (
          <View style={styles.avatar}>
            <Ionicons name="person" size={20} color={Colors.primary} />
          </View>
        )}
        <Text style={styles.name}>{riderName}</Text>
      </View>

      <View style={styles.route}>
        <View style={styles.routeItem}>
          <Ionicons name="ellipse" size={10} color={Colors.primary} />
          <Text style={styles.routeText} numberOfLines={1}>
            {pickup}
          </Text>
        </View>
        <View style={styles.routeItem}>
          <Ionicons name="ellipse" size={10} color={Colors.mutedText} />
          <Text style={styles.routeText} numberOfLines={1}>
            {dropoff}
          </Text>
        </View>
      </View>

      <Pressable style={styles.continueBtn} onPress={onContinue}>
        <Text style={styles.continueText}>Continue ride</Text>
        <Ionicons name="arrow-forward" size={18} color={Colors.white} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.primary,
    padding: Spacing.lg,
    gap: Spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  statusText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: Colors.primary,
  },
  price: {
    fontFamily: Fonts.extraBold,
    fontSize: 20,
    color: Colors.primary,
  },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  route: {
    gap: Spacing.sm,
  },
  routeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  routeText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.darkGray,
  },
  continueBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingVertical: 14,
    marginTop: Spacing.xs,
  },
  continueText: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.white,
  },
});
