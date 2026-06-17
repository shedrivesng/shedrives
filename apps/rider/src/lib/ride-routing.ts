import type { Href } from 'expo-router';
import type { Ride } from '@shedrives/api';

// Where the rider belongs for a given ride. Once a driver CONFIRMS (accepted) the
// rider is pinned to the chat/message screen; once the trip STARTS (in_progress)
// they're pinned to the map. This holds for the whole life of the ride — even
// across app restarts (e.g. the phone died and they reopened the app) — until the
// ride completes or is cancelled.
export type RiderRideTarget = 'tracking' | 'chat' | 'summary' | 'home';

export function riderRideTarget(status: Ride['status']): RiderRideTarget {
  switch (status) {
    case 'requested': // still finding a driver — stay on the tracking screen
    case 'in_progress': // trip underway — the map
      return 'tracking';
    case 'accepted': // driver confirmed — coordinate in chat
    case 'arrived':
      return 'chat';
    case 'completed':
      return 'summary';
    case 'cancelled':
    default:
      return 'home';
  }
}

function hrefForTarget(target: RiderRideTarget, ride: Ride): Href {
  switch (target) {
    case 'tracking':
      return {
        pathname: '/ride-tracking',
        params: { rideId: ride.id, fare: String(ride.fare ?? '') },
      } as Href;
    case 'chat':
      return { pathname: '/chat/[id]', params: { id: ride.id } } as Href;
    case 'summary':
      return {
        pathname: '/ride-summary',
        params: {
          rideId: ride.id,
          driverId: ride.driver_id ?? '',
          rideTypeId: ride.ride_type ?? '',
          fare: String(ride.fare ?? ''),
          driverName: ride.driver_name ?? '',
        },
      } as Href;
    case 'home':
      return '/(tabs)/home' as Href;
  }
}

/**
 * Given a ride and the screen the rider is currently on, return the route they
 * should be redirected to — or null if they're already in the right place. Each
 * ride-aware screen calls this on every status change to keep the rider pinned.
 */
export function riderRideRedirect(ride: Ride, current: RiderRideTarget): Href | null {
  const target = riderRideTarget(ride.status);
  if (target === current) return null;
  return hrefForTarget(target, ride);
}
