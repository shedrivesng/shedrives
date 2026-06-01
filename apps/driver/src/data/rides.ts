// Mock ride-history data (no backend yet).
export type PaymentMethod = 'cash' | 'bank-transfer';

export type TripStatus = 'finished' | 'declined' | 'cancelled';

export type TripHistoryEntry = {
  id: string;
  status: TripStatus;
  dateLabel: string;
  location: string;
  amount?: number;
  // When status === 'finished', tripId points to a recentTrips entry the detail screen knows about.
  tripId?: string;
};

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
  // Detail-screen fields:
  pickedUpAt: string; // when the driver ticked off pickup
  droppedOffAt: string; // when the driver ticked off drop-off
  payment: {
    baseFare: number;
    distanceCharge: number;
    serviceFee: number;
    total: number;
    method: PaymentMethod;
  };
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
    pickedUpAt: '9:35 AM',
    droppedOffAt: '9:47 AM',
    payment: {
      baseFare: 800,
      distanceCharge: 2240,
      serviceFee: 200,
      total: 3240,
      method: 'cash',
    },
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
    pickedUpAt: '8:20 AM',
    droppedOffAt: '8:30 AM',
    payment: {
      baseFare: 800,
      distanceCharge: 990,
      serviceFee: 100,
      total: 1890,
      method: 'bank-transfer',
    },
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
    pickedUpAt: '7:50 PM',
    droppedOffAt: '8:18 PM',
    payment: {
      baseFare: 800,
      distanceCharge: 4420,
      serviceFee: 200,
      total: 5420,
      method: 'bank-transfer',
    },
  },
];

export const tripHistory: TripHistoryEntry[] = [
  {
    id: 'h1',
    status: 'finished',
    dateLabel: '30 May, 16:40',
    location: 'Near A Close, Lagos',
    amount: 3420.03,
    tripId: '1',
  },
  {
    id: 'h2',
    status: 'declined',
    dateLabel: '30 May, 16:40',
    location: 'Near Chris Alli Cres, Ikoyi 106104, Lagos',
  },
  {
    id: 'h3',
    status: 'finished',
    dateLabel: '30 May, 15:31',
    location: 'Near Meadow Hall Way, Lagos',
    amount: 3240.03,
    tripId: '2',
  },
  {
    id: 'h4',
    status: 'declined',
    dateLabel: '30 May, 15:29',
    location: 'Near Olori Muyibat Oyefusi Street, Lagos',
  },
  {
    id: 'h5',
    status: 'finished',
    dateLabel: '29 May, 09:12',
    location: 'Near Choba Campus, Port Harcourt',
    amount: 1890.0,
    tripId: '3',
  },
  {
    id: 'h6',
    status: 'cancelled',
    dateLabel: '28 May, 22:04',
    location: 'Near Trans Amadi, Port Harcourt',
  },
];
