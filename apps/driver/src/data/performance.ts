// Mock performance data backing the Driver Score and Star Rating detail
// screens. Replace with real values from the ratings/rides backend later.

export type ScoreFactor = {
  id: string;
  label: string;
  // 0–100, how well the driver is doing on this factor.
  percent: number;
  // Short hint shown under the bar.
  hint: string;
};

export const driverScore = {
  // Overall score out of 100.
  value: 67,
  status: 'warning' as 'good' | 'warning',
  statusLabel: 'Needs improvement',
  summary:
    'Your driver score reflects how reliably you accept and complete rides. A higher score unlocks rewards and priority on new requests.',
  factors: [
    {
      id: 'acceptance',
      label: 'Acceptance rate',
      percent: 30,
      hint: 'Accept more of the requests sent to you',
    },
    {
      id: 'completion',
      label: 'Completion rate',
      percent: 88,
      hint: 'Finish the rides you accept',
    },
    {
      id: 'cancellation',
      label: 'Low cancellations',
      percent: 72,
      hint: 'Avoid cancelling after accepting',
    },
    {
      id: 'rating',
      label: 'Rider ratings',
      percent: 98,
      hint: 'Keep riders happy for top marks',
    },
  ] satisfies ScoreFactor[],
  tips: [
    'Accept requests within the first few seconds.',
    'Only go online when you can complete trips.',
    'Keep your vehicle clean and arrive on time.',
  ],
};

export type RatingReview = {
  id: string;
  riderName: string;
  stars: number;
  dateLabel: string;
  comment: string;
};

export const starRating = {
  average: 4.9,
  totalRatings: 412,
  // Count of ratings per star bucket, index 0 = 5★ … index 4 = 1★.
  distribution: [
    { stars: 5, count: 372 },
    { stars: 4, count: 28 },
    { stars: 3, count: 7 },
    { stars: 2, count: 3 },
    { stars: 1, count: 2 },
  ],
  reviews: [
    {
      id: 'rv1',
      riderName: 'Amara N.',
      stars: 5,
      dateLabel: '2 days ago',
      comment: 'Super friendly and got me to work right on time. Thank you!',
    },
    {
      id: 'rv2',
      riderName: 'Tola B.',
      stars: 5,
      dateLabel: '5 days ago',
      comment: 'Very clean car and a smooth, safe drive.',
    },
    {
      id: 'rv3',
      riderName: 'Zainab K.',
      stars: 4,
      dateLabel: '1 week ago',
      comment: 'Great trip overall, just a few minutes late to pickup.',
    },
  ] satisfies RatingReview[],
};
