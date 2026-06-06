import type { Ionicons } from '@expo/vector-icons';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export type RideTypeId = 'sheGo' | 'sheComfort' | 'sheElite';

export type RideType = {
  id: RideTypeId;
  name: string;
  description: string;
  icon: IconName;
  priceNgn: number;
  waitMins: number;
};

export const RIDE_TYPES: RideType[] = [
  {
    id: 'sheGo',
    name: 'SheGo',
    description: 'Affordable rides for everyday trips',
    icon: 'car-outline',
    priceNgn: 2200,
    waitMins: 7,
  },
  {
    id: 'sheComfort',
    name: 'SheComfort',
    description: 'Premium cars with top-rated drivers',
    icon: 'car-sport-outline',
    priceNgn: 4000,
    waitMins: 1,
  },
  {
    id: 'sheElite',
    name: 'SheElite',
    description: 'Share the ride and split the cost',
    icon: 'bus-outline',
    priceNgn: 3800,
    waitMins: 5,
  },
];

export type NearbyDriver = {
  id: string;
  name: string;
  initial: string;
  rating: number;
  waitMins: number;
  carModel: string;
  plateNo: string;
  topRated?: boolean;
};

export const NEARBY_DRIVERS: NearbyDriver[] = [
  {
    id: 'd-1',
    name: 'Eliza Okoye',
    initial: 'E',
    rating: 4.9,
    waitMins: 2,
    carModel: 'Toyota Honda Luxury Electric',
    plateNo: 'APP-456CV',
    topRated: true,
  },
  {
    id: 'd-2',
    name: 'Mercy Chinda',
    initial: 'M',
    rating: 4.8,
    waitMins: 4,
    carModel: 'Honda Accord',
    plateNo: 'LND-321XY',
  },
  {
    id: 'd-3',
    name: 'Aisha Bello',
    initial: 'A',
    rating: 4.7,
    waitMins: 6,
    carModel: 'Kia Picanto',
    plateNo: 'PHC-908AB',
  },
];

export type PaymentMethod = {
  id: string;
  label: string;
  icon: IconName;
};

export const PAYMENT_METHODS: PaymentMethod[] = [
  { id: 'opay-4242', label: 'Opay •••• 4242', icon: 'card-outline' },
  { id: 'visa-8821', label: 'Visa •••• 8821', icon: 'card-outline' },
  { id: 'bank', label: 'Bank transfer', icon: 'business-outline' },
];
