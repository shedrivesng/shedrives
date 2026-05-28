// Mock ride-history data (no backend yet).
export type DriverTrip = {
  id: string;
  riderName: string;
  riderVerified: boolean;
  dateLabel: string;
  price: number;
  distanceMiles: string;
  pickup: string;
  dropoff: string;
  durationMin: number;
  rating: number;
};

export type RideFilter = 'today' | 'weekly';

export const tripStats = {
  totalTrips: 42,
  hoursActive: '8.5h',
};

export const recentTrips: DriverTrip[] = [
  {
    id: '1',
    riderName: 'Odugaverra Mitchell',
    riderVerified: true,
    dateLabel: 'Today, 9:35 AM',
    price: 3240,
    distanceMiles: '8.2',
    pickup: 'Mile 1 Park, Ikwerre Rd',
    dropoff: 'The Joke Hotel, GRA',
    durationMin: 12,
    rating: 5.0,
  },
  {
    id: '2',
    riderName: 'Ella Richardson',
    riderVerified: true,
    dateLabel: 'Today, 8:20 AM',
    price: 1890,
    distanceMiles: '4.5',
    pickup: 'Choba Campus, Uniport',
    dropoff: 'Rumuogholu Market',
    durationMin: 10,
    rating: 4.9,
  },
  {
    id: '3',
    riderName: 'Chidinma Eride',
    riderVerified: true,
    dateLabel: 'Yesterday, 7:50 PM',
    price: 5420,
    distanceMiles: '14.0',
    pickup: 'Hotel Presidential, GRA',
    dropoff: 'Port Harcourt Intl Airport, NTA',
    durationMin: 28,
    rating: 4.8,
  },
];
