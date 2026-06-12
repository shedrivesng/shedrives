// Scheduled-ride requests a driver can browse ahead of time. Backed by Supabase
// (@shedrives/api `scheduled-rides`); RLS lets drivers read every rider's rows
// (migration 0016). This module maps the flat DB rows to the card's view model
// (nested coords for the route preview).
import {
  claimScheduledRide as apiClaim,
  listAllScheduledRides,
  type ScheduledRideRow,
} from '@shedrives/api';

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

// Fallback coords (Port Harcourt) when a row was saved without a route.
const FALLBACK_PICKUP: LatLng = { latitude: 4.8156, longitude: 7.0498 };
const FALLBACK_DROPOFF: LatLng = { latitude: 4.8472, longitude: 7.0336 };

// Flat DB row → card view model.
function fromRow(r: ScheduledRideRow): ScheduledRide {
  return {
    id: r.id,
    price: r.price,
    windowLabel: r.window_label,
    dayGroup: r.day_group,
    distanceKm: r.distance_km ?? 0,
    durationMin: r.duration_min ?? 0,
    pickup: r.pickup,
    dropoff: r.dropoff,
    pickupCoord: {
      latitude: r.pickup_lat ?? FALLBACK_PICKUP.latitude,
      longitude: r.pickup_lng ?? FALLBACK_PICKUP.longitude,
    },
    dropoffCoord: {
      latitude: r.dropoff_lat ?? FALLBACK_DROPOFF.latitude,
      longitude: r.dropoff_lng ?? FALLBACK_DROPOFF.longitude,
    },
  };
}

/**
 * Open scheduled rides a driver can still claim — every rider's booking that no
 * driver has taken yet, newest first (drivers only — RLS scoped). Once a driver
 * claims one it drops out of this queue.
 */
export async function getScheduledRides(): Promise<ScheduledRide[]> {
  const rows = await listAllScheduledRides();
  return rows.filter((r) => !r.driver_id).map(fromRow);
}

/**
 * Claim a scheduled ride for the signed-in driver. Returns true on success, or
 * false if another driver grabbed it first (so the screen can tell the driver).
 */
export async function claimScheduledRide(id: string): Promise<boolean> {
  const row = await apiClaim(id);
  return row !== null;
}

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
