import type { Ride } from '@/components/rides/ride-card';

export type RideSection = 'this-week' | 'earlier-this-month' | 'older';

export type RideWithSection = Ride & { section: RideSection };

export const SECTION_LABELS: Record<RideSection, string> = {
  'this-week': 'This Week',
  'earlier-this-month': 'Earlier This Month',
  older: 'Older',
};

export const SECTION_ORDER: RideSection[] = ['this-week', 'earlier-this-month', 'older'];

export const RIDE_HISTORY: RideWithSection[] = [
  {
    id: 'r-001',
    status: 'completed',
    driverName: 'Ella Ephriam',
    driverInitial: 'E',
    driverVerified: true,
    rating: 4.9,
    carModel: 'Toyota',
    priceNgn: 4250,
    dateLabel: 'Oct 24, 08:30 AM',
    pickup: 'The Autograph, GRA, Rd',
    destination: 'Bonn Boutique, Ada George Rd.',
    section: 'this-week',
    payment: {
      baseFare: 4000,
      fees: [{ label: 'Waiting fee', amount: 250 }],
      total: 4250,
      method: { label: 'Mastercard •• 4242', icon: 'card-outline' },
    },
  },
  {
    id: 'r-002',
    status: 'completed',
    driverName: 'Mercy Chinda',
    driverInitial: 'M',
    driverVerified: true,
    rating: 5.0,
    carModel: 'BMW iX',
    priceNgn: 6820,
    dateLabel: 'Oct 22, 06:15 PM',
    pickup: 'Ust Main Gate, Ikwerre Road',
    destination: 'House on the Rock, GRA',
    section: 'this-week',
    payment: {
      baseFare: 6500,
      fees: [{ label: 'Peak hour surcharge', amount: 320 }],
      total: 6820,
      method: { label: 'Visa •• 8821', icon: 'card-outline' },
    },
  },
  {
    id: 'r-003',
    status: 'cancelled',
    priceNgn: 0,
    dateLabel: 'Oct 15, 02:45 PM',
    pickup: '11 Olunda St. NTA Rd',
    destination: 'Golf Estate, Trans Amadi Rd',
    section: 'earlier-this-month',
  },
  {
    id: 'r-004',
    status: 'completed',
    driverName: 'Elizabeth Okoye',
    driverInitial: 'E',
    driverVerified: true,
    rating: 4.8,
    carModel: 'Honda Accord',
    priceNgn: 3110,
    dateLabel: 'Oct 12, 11:20 AM',
    pickup: '28 Kaduna St, D-Line',
    destination: '31 Unique St, off Aker Rd',
    section: 'earlier-this-month',
    payment: {
      baseFare: 3000,
      fees: [{ label: 'Waiting fee', amount: 110 }],
      total: 3110,
      method: { label: 'Mastercard •• 4242', icon: 'card-outline' },
    },
  },
  {
    id: 'r-005',
    status: 'completed',
    driverName: 'Aisha Bello',
    driverInitial: 'A',
    driverVerified: true,
    rating: 4.7,
    carModel: 'Kia Picanto',
    priceNgn: 2480,
    dateLabel: 'Sep 28, 09:50 AM',
    pickup: 'Garden City Mall, Aba Rd',
    destination: 'Hotel Presidential, Aba Rd',
    section: 'older',
    payment: {
      baseFare: 2800,
      discount: { label: 'Loyalty discount', amount: 320 },
      total: 2480,
      method: { label: 'Bank transfer — Access Bank', icon: 'business-outline' },
    },
  },
  {
    id: 'r-006',
    status: 'cancelled',
    priceNgn: 0,
    dateLabel: 'Sep 14, 07:10 PM',
    pickup: 'Genesis Restaurant, GRA',
    destination: 'Pleasure Park, GRA',
    section: 'older',
  },
];
