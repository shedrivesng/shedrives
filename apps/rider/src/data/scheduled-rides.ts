// Rider scheduled rides. Backed by Supabase (@shedrives/api `scheduled-rides`).
// This module owns the view-model shape (nested coords) the cards render and
// maps the flat DB rows to/from it; the schedule flow creates rows and the list
// screen reads them. Each entry carries coords so the card can render a route
// preview.
import {
  createScheduledRide as apiCreate,
  deleteScheduledRide as apiDelete,
  listScheduledRides as apiList,
  type ScheduledRideRow,
} from '@shedrives/api';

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
  // The exact pickup moment (ISO) the ride auto-starts at; null on legacy rows.
  scheduledFor: string | null;
  // Chosen ride tier + its per-minute rate, carried into the converted live ride.
  rideType: string | null;
  ratePerMin: number | null;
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

// Flat DB row → view model.
function fromRow(r: ScheduledRideRow): ScheduledRide {
  return {
    id: r.id,
    price: r.price,
    windowLabel: r.window_label,
    dayGroup: r.day_group,
    scheduledFor: r.scheduled_for,
    rideType: r.ride_type,
    ratePerMin: r.rate_per_min,
    distanceKm: r.distance_km ?? 0,
    durationMin: r.duration_min ?? 0,
    pickup: r.pickup,
    dropoff: r.dropoff,
    driverName: r.driver_name ?? '',
    pickupCoord: {
      latitude: r.pickup_lat ?? PH_PICKUP.latitude,
      longitude: r.pickup_lng ?? PH_PICKUP.longitude,
    },
    dropoffCoord: {
      latitude: r.dropoff_lat ?? PH_DROPOFF.latitude,
      longitude: r.dropoff_lng ?? PH_DROPOFF.longitude,
    },
  };
}

/** The signed-in user's scheduled rides, newest first. */
export async function getScheduledRides(): Promise<ScheduledRide[]> {
  const rows = await apiList();
  return rows.map(fromRow);
}

export async function addScheduledRide(ride: Omit<ScheduledRide, 'id'>): Promise<ScheduledRide> {
  const row = await apiCreate({
    price: ride.price,
    window_label: ride.windowLabel,
    day_group: ride.dayGroup,
    scheduled_for: ride.scheduledFor,
    ride_type: ride.rideType,
    rate_per_min: ride.ratePerMin,
    distance_km: ride.distanceKm,
    duration_min: ride.durationMin,
    pickup: ride.pickup,
    dropoff: ride.dropoff,
    driver_name: ride.driverName || null,
    pickup_lat: ride.pickupCoord.latitude,
    pickup_lng: ride.pickupCoord.longitude,
    dropoff_lat: ride.dropoffCoord.latitude,
    dropoff_lng: ride.dropoffCoord.longitude,
  });
  return fromRow(row);
}

export async function removeScheduledRide(id: string): Promise<void> {
  await apiDelete(id);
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
