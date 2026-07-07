// Usage: npm install --no-save @resvg/resvg-js && node scripts/generate-map-pins.js
// Regenerates packages/ui/assets/pins/*.png after a pin design change.
// Generates the SheDrives map-pin PNGs (route pins, ETA bubbles, pulse dot)
// from SVG using the app's real Plus Jakarta Sans fonts, at 1x/2x/3x.
const { Resvg } = require('@resvg/resvg-js');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'packages/ui/assets/pins');
const FONTS = [
  path.join(ROOT, 'node_modules/@expo-google-fonts/plus-jakarta-sans/600SemiBold/PlusJakartaSans_600SemiBold.ttf'),
  path.join(ROOT, 'node_modules/@expo-google-fonts/plus-jakarta-sans/800ExtraBold/PlusJakartaSans_800ExtraBold.ttf'),
];

const PINK = '#ff1493';
const BLACK = '#000000';
const WHITE = '#ffffff';

const SHADOW = `<filter id="s" x="-40%" y="-40%" width="180%" height="180%">
  <feDropShadow dx="0" dy="1.5" stdDeviation="2" flood-color="#000" flood-opacity="0.25"/>
</filter>`;

// ---------- Route pins: pill + tail + dot, dot bottom flush with canvas ----------
// All measurements are 1x logical px, mirroring the old RN styles
// (pill radius 12, tail 10x6, dot 14 w/ 3px border, label SB10, value XB13).
function routePin({ pillW, pillH, bg, dotFill, dotStroke, lines }) {
  const PAD_X = 8; // side room for the pill shadow
  const PAD_TOP = 4;
  const W = pillW + PAD_X * 2;
  const TAIL_H = 6;
  const DOT = 14;
  const H = PAD_TOP + pillH + TAIL_H + 1 + DOT;
  const cx = W / 2;
  const pillX = PAD_X;
  const pillY = PAD_TOP;
  const tailY = pillY + pillH;

  const text = lines
    .map(
      (l) =>
        `<text x="${cx}" y="${pillY + l.baseline}" text-anchor="middle" font-family="Plus Jakarta Sans" font-weight="${l.weight}" font-size="${l.size}" fill="${WHITE}" fill-opacity="${l.opacity}">${l.text}</text>`
    )
    .join('\n');

  return {
    w: W,
    h: H,
    svg: `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
${SHADOW}
<rect x="${pillX}" y="${pillY}" width="${pillW}" height="${pillH}" rx="12" fill="${bg}" filter="url(#s)"/>
${text}
<polygon points="${cx - 5},${tailY} ${cx + 5},${tailY} ${cx},${tailY + TAIL_H}" fill="${bg}"/>
<circle cx="${cx}" cy="${H - DOT / 2}" r="${(DOT - 3) / 2}" fill="${dotFill}" stroke="${dotStroke}" stroke-width="3"/>
</svg>`,
  };
}

const routePins = {
  // Searching screen: "Pickup here / Tap to edit" (tappable)
  'pin-pickup-edit': routePin({
    pillW: 92,
    pillH: 38,
    bg: PINK,
    dotFill: WHITE,
    dotStroke: PINK,
    lines: [
      { text: 'Pickup here', size: 10, weight: 600, opacity: 0.85, baseline: 15 },
      { text: 'Tap to edit', size: 13, weight: 800, opacity: 1, baseline: 30 },
    ],
  }),
  // Booking confirm fallback when no ETA is known
  'pin-pickup-here': routePin({
    pillW: 78,
    pillH: 24,
    bg: PINK,
    dotFill: WHITE,
    dotStroke: PINK,
    lines: [{ text: 'Pickup here', size: 11, weight: 600, opacity: 1, baseline: 16 }],
  }),
  'pin-pickup': routePin({
    pillW: 56,
    pillH: 24,
    bg: PINK,
    dotFill: WHITE,
    dotStroke: PINK,
    lines: [{ text: 'Pickup', size: 11, weight: 600, opacity: 1, baseline: 16 }],
  }),
  'pin-dropoff': routePin({
    pillW: 70,
    pillH: 24,
    bg: BLACK,
    dotFill: PINK,
    dotStroke: WHITE,
    lines: [{ text: 'Drop-off', size: 11, weight: 600, opacity: 1, baseline: 16 }],
  }),
};

// ---------- ETA bubble: bubble + stem + halo/dot (EtaPin geometry) ----------
function etaBubble(minutes) {
  const W = 66;
  const BUBBLE_H = 52;
  const STEM_H = 20;
  const HALO = 54;
  const H = BUBBLE_H + STEM_H + HALO; // 126, anchor y = 99/126 like the old EtaPin
  const cx = W / 2;
  const bubbleW = 54;
  const bx = (W - bubbleW) / 2;
  const haloCy = BUBBLE_H + STEM_H + HALO / 2;
  return {
    w: W,
    h: H,
    svg: `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
${SHADOW}
<circle cx="${cx}" cy="${haloCy}" r="${HALO / 2}" fill="rgba(255,20,147,0.15)"/>
<rect x="${cx - 1.5}" y="${BUBBLE_H - 2}" width="3" height="${STEM_H + 2}" fill="${PINK}"/>
<rect x="${bx}" y="0" width="${bubbleW}" height="${BUBBLE_H}" rx="16" fill="${PINK}" filter="url(#s)"/>
<text x="${cx}" y="26" text-anchor="middle" font-family="Plus Jakarta Sans" font-weight="800" font-size="19" fill="${WHITE}">${minutes}</text>
<text x="${cx}" y="40" text-anchor="middle" font-family="Plus Jakarta Sans" font-weight="600" font-size="11" fill="${WHITE}" fill-opacity="0.9">min</text>
<circle cx="${cx}" cy="${haloCy}" r="6.5" fill="${PINK}" stroke="${WHITE}" stroke-width="3"/>
</svg>`,
  };
}

// ---------- Pulse dot (Android static rider-location marker) ----------
function pulseDot() {
  const W = 44;
  return {
    w: W,
    h: W,
    svg: `<svg width="${W}" height="${W}" viewBox="0 0 ${W} ${W}" xmlns="http://www.w3.org/2000/svg">
<circle cx="22" cy="22" r="19" fill="rgba(255,20,147,0.18)"/>
<circle cx="22" cy="22" r="9" fill="${PINK}" stroke="${WHITE}" stroke-width="2"/>
</svg>`,
  };
}

// ---------- Render ----------
fs.mkdirSync(OUT, { recursive: true });
const jobs = { ...routePins, 'pulse-dot': pulseDot() };
for (let m = 1; m <= 20; m++) jobs[`eta-${m}`] = etaBubble(m);

for (const [name, { svg }] of Object.entries(jobs)) {
  for (const scale of [1, 2, 3]) {
    const r = new Resvg(svg, {
      fitTo: { mode: 'zoom', value: scale },
      font: { fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: 'Plus Jakarta Sans' },
    });
    const suffix = scale === 1 ? '' : `@${scale}x`;
    fs.writeFileSync(path.join(OUT, `${name}${suffix}.png`), r.render().asPng());
  }
}
console.log(`wrote ${Object.keys(jobs).length} designs x3 densities to ${OUT}`);
