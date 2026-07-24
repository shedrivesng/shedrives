// One-off generator for the driver-KYC vehicle make→model data.
// Pulls model lists per make from NHTSA's free vPIC API (no key) so the KYC
// dropdown isn't a hand-typed list that keeps missing cars (e.g. the Toyota
// "Corolla Matrix"). Plain GetModelsForMake returns EVERYTHING a brand made
// (motorcycles, heavy trucks, every trim — Suzuki alone is ~400), which is
// unusable in a scroll dropdown. So we union only the passenger-fleet vehicle
// types a ride-hailing driver would have: car + mpv (SUV/crossover/minivan) +
// truck (pickup). Makes are ordered by how common they are on Nigerian roads;
// models are de-duped + alphabetised. Re-run with:
//   node scripts/fetch-vehicle-data.mjs > /tmp/vehicleData.json
// then paste the object into apps/driver/src/data/onboarding.ts.

// Curated, Nigeria-relevant makes (vPIC is case-insensitive on the make name).
const MAKES = [
  'Toyota', 'Lexus', 'Honda', 'Acura', 'Nissan', 'Infiniti',
  'Mercedes-Benz', 'BMW', 'Audi', 'Volkswagen', 'Hyundai', 'Kia',
  'Ford', 'Chevrolet', 'GMC', 'Jeep', 'Dodge', 'Mazda',
  'Mitsubishi', 'Suzuki', 'Subaru', 'Land Rover', 'Volvo', 'Jaguar',
  'Porsche', 'MINI', 'Peugeot', 'Renault', 'Fiat',
];

const TYPES = ['car', 'mpv', 'truck'];

const url = (make, type) =>
  `https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMakeYear/make/${encodeURIComponent(make)}/vehicletype/${type}?format=json`;

async function fetchJson(u, tries = 3) {
  for (let i = 1; i <= tries; i++) {
    try {
      const res = await fetch(u);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      if (i === tries) throw e;
      await new Promise((r) => setTimeout(r, 500 * i)); // back off, then retry
    }
  }
}

async function modelsFor(make) {
  const names = new Set();
  for (const type of TYPES) {
    const json = await fetchJson(url(make, type));
    for (const r of json.Results ?? []) {
      const name = (r.Model_Name ?? '').trim();
      if (name) names.add(name);
    }
  }
  return [...names].sort((a, b) => a.localeCompare(b));
}

const out = {};
for (const make of MAKES) {
  try {
    const models = await modelsFor(make);
    out[make] = models;
    console.error(`ok   ${make.padEnd(16)} ${models.length} models`);
  } catch (e) {
    console.error(`FAIL ${make.padEnd(16)} ${e.message}`);
  }
}

// Object literal on stdout; progress logs on stderr so a redirect stays clean.
process.stdout.write(JSON.stringify(out, null, 2));
