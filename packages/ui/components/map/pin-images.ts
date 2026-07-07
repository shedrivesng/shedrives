// Pre-rendered map-pin bitmaps (assets/pins/, built by scripts/generate-map-pins.js).
//
// Why images instead of view-based markers: Android draws a custom marker by
// SNAPSHOTTING its child view into a bitmap, and on some devices that capture
// lands half-painted no matter how often it's retaken — pins showed up
// "cracked". A real image file goes through the native pin path (the same one
// Google Maps' own pins use), so it renders correctly on every device. This is
// also how Bolt/Uber pins work: they're pre-made bitmaps, not live views.
//
// The requires must stay literal (Metro resolves assets statically).

export const PIN_IMAGES = {
  // "Pickup here / Tap to edit" — the editable pickup pin while searching.
  pickupEdit: require('../../assets/pins/pin-pickup-edit.png'),
  // "Pickup here" — booking confirm step when no ETA is known.
  pickupHere: require('../../assets/pins/pin-pickup-here.png'),
  pickup: require('../../assets/pins/pin-pickup.png'),
  dropoff: require('../../assets/pins/pin-dropoff.png'),
  // Static halo + dot for the rider's live location (Android).
  pulseDot: require('../../assets/pins/pulse-dot.png'),
} as const;

// Bolt-style "N min" pickup bubbles. Covers every realistic dispatch ETA
// (production wait_mins are 4–6); EtaPin falls back to the plain pickup pin
// for anything outside the range.
export const ETA_BUBBLES: Record<number, number> = {
  1: require('../../assets/pins/eta-1.png'),
  2: require('../../assets/pins/eta-2.png'),
  3: require('../../assets/pins/eta-3.png'),
  4: require('../../assets/pins/eta-4.png'),
  5: require('../../assets/pins/eta-5.png'),
  6: require('../../assets/pins/eta-6.png'),
  7: require('../../assets/pins/eta-7.png'),
  8: require('../../assets/pins/eta-8.png'),
  9: require('../../assets/pins/eta-9.png'),
  10: require('../../assets/pins/eta-10.png'),
  11: require('../../assets/pins/eta-11.png'),
  12: require('../../assets/pins/eta-12.png'),
  13: require('../../assets/pins/eta-13.png'),
  14: require('../../assets/pins/eta-14.png'),
  15: require('../../assets/pins/eta-15.png'),
  16: require('../../assets/pins/eta-16.png'),
  17: require('../../assets/pins/eta-17.png'),
  18: require('../../assets/pins/eta-18.png'),
  19: require('../../assets/pins/eta-19.png'),
  20: require('../../assets/pins/eta-20.png'),
};
