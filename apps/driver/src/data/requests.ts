// Shape of a ride request as rendered by the Requests tab and accept modal.
// The rows themselves come from the live API (listAvailableRequests); this type
// is the shared view-model the screens map those rows into.
export type RiderGender = 'female' | 'male';

export type RideRequest = {
  id: string;
  name: string;
  avatarUrl: string | null;
  rating: number;
  // Tier label (SheGo / SheComfort / SheElite) resolved from the ride's type id.
  tier: string;
  price: string;
  // Approach leg: driver → pickup ("away").
  distanceMiles: string;
  etaMin: number;
  // Trip leg: pickup → drop-off.
  tripKm: string;
  tripMin: number;
  pickup: string;
  dropoff: string;
  payment: string;
  gender: RiderGender;
};
