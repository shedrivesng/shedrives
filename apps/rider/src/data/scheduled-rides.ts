// Rider scheduled rides. No backend yet, so this is a small in-memory store:
// the schedule flow appends to it and the list screen reads from it (refreshing
// on focus). Each entry carries coords so the card can render a route preview.

export type LatLng = {
  latitude: number;
  longitude: number;
};

export type ScheduledRide = {
  id: string;
  // Estimated fare for the trip, in naira.
  price: number;
  // Human-readable pickup window, e.g. "Tomorrow, 07:00".
  windowLabel: string;
  // Bucket the card is grouped under on the list ("Today", "Tomorrow"…).
  dayGroup: string;
  distanceKm: number;
  durationMin: number;
  pickup: string;
  dropoff: string;
  driverName: string;
  pickupCoord: LatLng;
  dropoffCoord: LatLng;
};

const PH_PICKUP: LatLng = { latitude: 4.8156, longitude: 7.0498 };
const PH_DROPOFF: LatLng = { latitude: 4.8472, longitude: 7.0336 };

// Seeded so the list isn't empty on first open.
const seed: ScheduledRide[] = [
  {
    id: 'sr1',
    price: 3200,
    windowLabel: 'Tomorrow, 07:30',
    dayGroup: 'Tomorrow',
    distanceKm: 8.2,
    durationMin: 18,
    pickup: '12 Rumuola Road, GRA Phase 2',
    dropoff: 'Garden City Mall, Aba Road',
    driverName: 'Blessing N.',
    pickupCoord: PH_PICKUP,
    dropoffCoord: { latitude: 4.8312, longitude: 7.0156 },
  },
  {
    id: 'sr2',
    price: 5400,
    windowLabel: 'Fri, 18 Jul, 09:00',
    dayGroup: 'Fri, 18 Jul',
    distanceKm: 14.6,
    durationMin: 32,
    pickup: '12 Rumuola Road, GRA Phase 2',
    dropoff: 'Port Harcourt Airport, Omagwa',
    driverName: 'Chidinma O.',
    pickupCoord: PH_PICKUP,
    dropoffCoord: { latitude: 5.0154, longitude: 6.9496 },
  },
];

// Mutable store (module-scoped). Mirrors what a backend list would return.
let rides: ScheduledRide[] = [...seed];

export function getScheduledRides(): ScheduledRide[] {
  return rides;
}

export function addScheduledRide(ride: Omit<ScheduledRide, 'id'>): ScheduledRide {
  const created: ScheduledRide = { ...ride, id: `sr${Date.now()}` };
  rides = [created, ...rides];
  return created;
}

export function removeScheduledRide(id: string): void {
  rides = rides.filter((r) => r.id !== id);
}

export function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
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

// Default coords used for rides created through the schedule flow (mock).
export const DEFAULT_PICKUP_COORD = PH_PICKUP;
export const DEFAULT_DROPOFF_COORD = PH_DROPOFF;
