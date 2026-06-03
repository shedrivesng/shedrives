// Mock active ride-request data (no backend yet).
export type RiderGender = 'female' | 'male';

export type RideRequest = {
  id: string;
  name: string;
  rating: number;
  price: string;
  distanceMiles: string;
  etaMin: number;
  pickup: string;
  dropoff: string;
  payment: string;
  gender: RiderGender;
};

export const rideRequests: RideRequest[] = [
  { id: '1', name: 'Sarah J.', rating: 4.9, price: '₦1,820', distanceMiles: '2.4', etaMin: 6, pickup: '12, Admiralty Way, Lekki Phase 1', dropoff: 'Victoria Island, Lagos', payment: 'Cash', gender: 'female' },
  { id: '2', name: 'Amaka R.', rating: 5.0, price: '₦3,200', distanceMiles: '4.1', etaMin: 12, pickup: '8, Freedom Way, Lekki Phase 2', dropoff: 'Chevron Drive, Lekki', payment: 'Cash', gender: 'female' },
  { id: '3', name: 'Ngozi A.', rating: 4.8, price: '₦2,450', distanceMiles: '3.2', etaMin: 9, pickup: '23, Paradise Street, Ikoyi', dropoff: 'Falomo, Ikoyi', payment: 'Cash', gender: 'female' },
  { id: '4', name: 'Tunde A.', rating: 4.7, price: '₦2,000', distanceMiles: '5.0', etaMin: 14, pickup: '5, Glover Road, Ikoyi', dropoff: 'Lekki Phase 1', payment: 'Cash', gender: 'male' },
];
