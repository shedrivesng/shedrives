// Driver metrics surfaced on the sidebar stat cards. These derive from the
// single source of truth in `performance.ts` so the numbers shown here always
// match the Driver Score / Star Rating detail screens. When a backend is wired
// up, update `performance.ts` and both places stay in sync.
import { driverScore, starRating } from './performance';

const acceptance = driverScore.factors.find((f) => f.id === 'acceptance');

export const driverSidebarStats = {
  driverScore: { value: `${driverScore.value}%`, status: driverScore.status },
  starRating: starRating.average.toFixed(2),
  acceptanceRate: `${acceptance?.percent ?? 0}%`,
};
