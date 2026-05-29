// Mock home-screen data (no backend yet).
export type RideRequest = {
  id: string;
  name: string;
  rating: number;
  price: string;
  distanceMiles: string;
  etaMin: number;
  pickup: string;
  dropoff: string;
};

export const driverLocation = 'Garrison Junction, Aba Rd';

export const todayStats = {
  earnings: '₦1,000',
  totalRides: 1,
  activeTime: '42m',
};

export const rideRequests: RideRequest[] = [
  { id: '1', name: 'Sarah J.', rating: 4.9, price: '₦1,820', distanceMiles: '2.4', etaMin: 6, pickup: 'Shoprite Mall, Aba Rd', dropoff: 'Airforce Base' },
  { id: '2', name: 'Amaka R.', rating: 5.0, price: '₦3,200', distanceMiles: '4.1', etaMin: 12, pickup: 'Agip Estate', dropoff: 'Choba Campus' },
  { id: '3', name: 'Ngozi A.', rating: 4.8, price: '₦2,450', distanceMiles: '3.2', etaMin: 9, pickup: 'GRA Phase 2', dropoff: 'Trans Amadi' },
];
