// Mock scheduled-ride requests a driver can accept ahead of time (no backend yet).
// Each entry carries map coords so the card can render a route preview.

export type LatLng = {
  latitude: number;
  longitude: number;
};

export type ScheduledRide = {
  id: string;
  // Estimated payout for the trip, in naira.
  price: number;
  // Human-readable pickup window, e.g. "Today, 04:20–04:30".
  windowLabel: string;
  // Bucket the card is grouped under on the list ("Today", "Tomorrow"…).
  dayGroup: string;
  distanceKm: number;
  durationMin: number;
  pickup: string;
  dropoff: string;
  pickupCoord: LatLng;
  dropoffCoord: LatLng;
};

export const scheduledRides: ScheduledRide[] = [
  {
    id: 'sr1',
    price: 4472.91,
    windowLabel: 'Today, 04:20–04:30',
    dayGroup: 'Today',
    distanceKm: 10.4,
    durationMin: 22,
    pickup: 'Near Ade Akinsanya Avenue, Ikeja',
    dropoff: 'Near Airport Service Road, Ikeja',
    pickupCoord: { latitude: 6.5921, longitude: 3.3414 },
    dropoffCoord: { latitude: 6.5774, longitude: 3.321 },
  },
  {
    id: 'sr2',
    price: 9805.38,
    windowLabel: 'Today, 04:20–04:30',
    dayGroup: 'Today',
    distanceKm: 33,
    durationMin: 48,
    pickup: 'Near Obafemi-Owode, Obafemi-Owode',
    dropoff: 'Near Ben Enzuenlen Road, Ikeja',
    pickupCoord: { latitude: 6.7489, longitude: 3.4521 },
    dropoffCoord: { latitude: 6.5921, longitude: 3.3414 },
  },
  {
    id: 'sr3',
    price: 2890.0,
    windowLabel: 'Tomorrow, 07:00–07:15',
    dayGroup: 'Tomorrow',
    distanceKm: 6.2,
    durationMin: 15,
    pickup: 'Near Allen Avenue, Ikeja',
    dropoff: 'Near Maryland Mall, Maryland',
    pickupCoord: { latitude: 6.6018, longitude: 3.3515 },
    dropoffCoord: { latitude: 6.5705, longitude: 3.3686 },
  },
  {
    id: 'sr4',
    price: 6120.5,
    windowLabel: 'Tomorrow, 18:30–18:45',
    dayGroup: 'Tomorrow',
    distanceKm: 18.7,
    durationMin: 35,
    pickup: 'Near Lekki Phase 1 Gate, Lekki',
    dropoff: 'Near Victoria Island, VI',
    pickupCoord: { latitude: 6.4474, longitude: 3.4727 },
    dropoffCoord: { latitude: 6.4281, longitude: 3.4219 },
  },
];

export function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

// Map region that frames both pickup and drop-off with a little padding.
export function regionForRide(ride: ScheduledRide) {
  const { pickupCoord: a, dropoffCoord: b } = ride;
  const latitude = (a.latitude + b.latitude) / 2;
  const longitude = (a.longitude + b.longitude) / 2;
  const latitudeDelta = Math.max(Math.abs(a.latitude - b.latitude) * 1.8, 0.02);
  const longitudeDelta = Math.max(Math.abs(a.longitude - b.longitude) * 1.8, 0.02);
  return { latitude, longitude, latitudeDelta, longitudeDelta };
}
