import { Ionicons } from '@expo/vector-icons';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Polyline } from 'react-native-maps';

import { MAP_PROVIDER } from '@shedrives/ui/components/map/map-provider';
import { StaticMarker } from '@shedrives/ui/components/map/static-marker';
import { useAnimatedPress } from '@shedrives/ui/hooks/use-animated-press';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { formatDuration } from '@shedrives/ui/lib/format-duration';

import {
  formatNaira,
  regionForRide,
  type ScheduledRide,
} from '@/data/scheduled-rides';

type Props = {
  ride: ScheduledRide;
  onPress: () => void;
};

export function ScheduledRideCard({ ride, onPress }: Props) {
  const press = useAnimatedPress(0.98);

  return (
    <Animated.View style={[styles.card, press.style]}>
      <Pressable
        style={styles.pressable}
        onPress={onPress}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}>
        {/* Header: payout + window */}
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.price}>{formatNaira(ride.price)}</Text>
            <Text style={styles.window}>{ride.windowLabel}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.mutedText} />
        </View>

        {/* Meta: duration + distance */}
        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Ionicons name="time-outline" size={15} color={Colors.primary} />
            <Text style={styles.metaText}>{formatDuration(ride.durationMin)}</Text>
          </View>
          <View style={styles.metaDivider} />
          <View style={styles.metaItem}>
            <Ionicons name="navigate-outline" size={15} color={Colors.primary} />
            <Text style={styles.metaText}>{ride.distanceKm} km</Text>
          </View>
        </View>

        {/* Map preview - non-interactive so the whole card stays tappable */}
        <View style={styles.mapWrap} pointerEvents="none">
          <MapView
            provider={MAP_PROVIDER}
            style={StyleSheet.absoluteFillObject}
            initialRegion={regionForRide(ride)}
            scrollEnabled={false}
            zoomEnabled={false}
            rotateEnabled={false}
            pitchEnabled={false}
            pointerEvents="none">
            <StaticMarker coordinate={ride.pickupCoord}>
              <View style={styles.pickupMarker}>
                <View style={styles.pickupMarkerInner} />
              </View>
            </StaticMarker>
            <StaticMarker coordinate={ride.dropoffCoord}>
              <View style={styles.dropMarker}>
                <Ionicons name="location" size={12} color={Colors.white} />
              </View>
            </StaticMarker>
            <Polyline
              coordinates={[ride.pickupCoord, ride.dropoffCoord]}
              strokeColor={Colors.primary}
              strokeWidth={3}
            />
          </MapView>
          <View style={styles.windowPill}>
            <Text style={styles.windowPillText}>{ride.windowLabel}</Text>
          </View>
        </View>

        {/* Route */}
        <View style={styles.routeCard}>
          <View style={styles.timeline}>
            <View style={styles.pickupDot}>
              <View style={styles.pickupDotInner} />
            </View>
            <View style={styles.connector} />
            <Ionicons name="location" size={16} color={Colors.primary} />
          </View>
          <View style={styles.routeText}>
            <Text style={styles.routeValue}>{ride.pickup}</Text>
            <Text style={styles.routeValue}>{ride.dropoff}</Text>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: '#f0e6eb',
    padding: Spacing.lg,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 2,
  },
  pressable: {
    gap: Spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerText: {
    gap: 2,
  },
  price: {
    fontFamily: Fonts.extraBold,
    fontSize: 18,
    color: Colors.black,
  },
  window: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.mutedText,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.black,
  },
  metaDivider: {
    width: 1,
    height: 14,
    backgroundColor: Colors.inputBorder,
  },
  mapWrap: {
    height: 150,
    borderRadius: Radius.md,
    overflow: 'hidden',
    backgroundColor: Colors.lightGray,
  },
  pickupMarker: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.white,
    borderWidth: 3,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickupMarkerInner: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Colors.primary,
  },
  dropMarker: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.white,
  },
  windowPill: {
    position: 'absolute',
    top: '50%',
    alignSelf: 'center',
    marginTop: -14,
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  windowPillText: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: Colors.white,
  },
  routeCard: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  timeline: {
    alignItems: 'center',
    paddingTop: 2,
  },
  pickupDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickupDotInner: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.primary,
  },
  connector: {
    width: 2,
    flex: 1,
    backgroundColor: Colors.inputBorder,
    marginVertical: 4,
  },
  routeText: {
    flex: 1,
    gap: Spacing.md,
    justifyContent: 'space-between',
  },
  routeValue: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.black,
    lineHeight: 19,
  },
});
