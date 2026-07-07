// Small geometry helpers for framing the map and drawing routes safely.
//
// Why this exists: react-native-maps' native `fitToCoordinates` can CRASH the
// app on Android when it's handed a degenerate bounding box (two identical
// points, e.g. the driver sitting on top of the pickup) or when it runs before
// the map view has been laid out ("Map size can't be 0"). Instead of calling
// that native API we compute a plain `Region` in JS and hand it to the much
// safer `animateToRegion`. As a bonus we control the padding ourselves, so the
// whole route always "compresses to fit" above the bottom sheet (the Bolt look).

export type Coord = { latitude: number; longitude: number };

export type Region = {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
};

// A coordinate is safe to hand to the native map only if both parts are finite
// real numbers inside the valid lat/lng range. A stray NaN/undefined (a bad GPS
// fix, a null DB column) reaching a <Polyline>/<Marker> hard-crashes the native
// map view, so every coord that touches the map is filtered through this.
export function isValidCoord(c: Coord | null | undefined): c is Coord {
  return (
    !!c &&
    Number.isFinite(c.latitude) &&
    Number.isFinite(c.longitude) &&
    Math.abs(c.latitude) <= 90 &&
    Math.abs(c.longitude) <= 180 &&
    // (0,0) is the "null island" off Africa — almost always an unset value.
    !(c.latitude === 0 && c.longitude === 0)
  );
}

export function sanitizeCoords(coords: (Coord | null | undefined)[] | null | undefined): Coord[] {
  if (!coords) return [];
  return coords.filter(isValidCoord);
}

type FitOptions = {
  // How much breathing room around the points (1 = tight, 1.5 = 50% margin).
  paddingFactor?: number;
  // Never zoom in tighter than this span (degrees) — stops a short/degenerate
  // route from slamming the camera to maximum zoom.
  minDelta?: number;
  // Fraction of the screen height covered by a bottom sheet (0–0.9). The route
  // is framed to sit in the VISIBLE band above the sheet, not behind it.
  bottomInsetFraction?: number;
};

// Build a Region that frames every point, with margin, biased so the content
// sits above a bottom sheet. Returns null if there's nothing valid to frame.
export function regionForCoords(
  coords: (Coord | null | undefined)[],
  { paddingFactor = 1.5, minDelta = 0.006, bottomInsetFraction = 0 }: FitOptions = {},
): Region | null {
  const pts = sanitizeCoords(coords);
  if (pts.length === 0) return null;

  let minLat = 90;
  let maxLat = -90;
  let minLng = 180;
  let maxLng = -180;
  for (const p of pts) {
    if (p.latitude < minLat) minLat = p.latitude;
    if (p.latitude > maxLat) maxLat = p.latitude;
    if (p.longitude < minLng) minLng = p.longitude;
    if (p.longitude > maxLng) maxLng = p.longitude;
  }

  let latDelta = Math.max(maxLat - minLat, 1e-4) * paddingFactor;
  let lngDelta = Math.max(maxLng - minLng, 1e-4) * paddingFactor;
  latDelta = Math.max(latDelta, minDelta);
  lngDelta = Math.max(lngDelta, minDelta);

  let centerLat = (minLat + maxLat) / 2;
  const centerLng = (minLng + maxLng) / 2;

  // Reserve the bottom `f` of the map for the sheet: grow the vertical span so
  // the content only needs the visible top band, then push the camera centre
  // south by half that reserved band so the route rides up above the sheet.
  const f = bottomInsetFraction;
  if (f > 0 && f < 0.9) {
    latDelta = latDelta / (1 - f);
    centerLat = centerLat - (latDelta * f) / 2;
  }

  return { latitude: centerLat, longitude: centerLng, latitudeDelta: latDelta, longitudeDelta: lngDelta };
}

// Compass bearing (degrees, 0 = north, clockwise) from `a` to `b`. Used to point
// a top-down car marker in the direction it's actually travelling.
export function bearingBetween(a: Coord, b: Coord): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

// Rough metres between two coords (equirectangular approximation — plenty for
// "did the car move enough to re-point it?" checks).
export function metresBetween(a: Coord, b: Coord): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const x = toRad(b.longitude - a.longitude) * Math.cos(toRad((a.latitude + b.latitude) / 2));
  const y = toRad(b.latitude - a.latitude);
  return Math.sqrt(x * x + y * y) * R;
}
