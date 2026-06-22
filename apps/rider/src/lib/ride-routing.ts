import type { Href } from 'expo-router';
import type { Ride } from '@shedrives/api';

// Where the rider belongs for a given ride. The 'tracking' screen is now the
// home base for the WHOLE active ride: finding a driver, the driver heading to
// pickup (a full draggable sheet over the map), and the trip itself. Chat is no
// longer a pinned destination — it's a screen the rider can open from the sheet
// and back out of, returning to the sheet. This holds across app restarts (e.g.
// the phone died and they reopened the app) until the ride completes/cancels.
export type RiderRideTarget = 'tracking' | 'chat' | 'summary' | 'home';

export function riderRideTarget(status: Ride['status']): RiderRideTarget {
  switch (status) {
    case 'requested': // still finding a driver
    case 'accepted': // driver confirmed — heading to pickup
    case 'arrived': // driver at the pickup point
    case 'in_progress': // trip underway
      return 'tracking';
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

/**
 * Redirect rule for the CHAT screen specifically. Chat is a transient screen the
 * rider opens over the ride sheet — so while the driver is still coordinating
 * (accepted/arrived) we leave the rider in chat. We only pull them out when the
 * trip starts (back to the map/sheet), or the ride ends (summary/home).
 */
export function riderChatRedirect(ride: Ride): Href | null {
  switch (ride.status) {
    case 'in_progress':
      return hrefForTarget('tracking', ride);
    case 'completed':
      return hrefForTarget('summary', ride);
    case 'cancelled':
      return hrefForTarget('home', ride);
    default:
      return null; // requested / accepted / arrived — stay in chat
  }
}
