export const Colors = {
  primary: '#ff1493',
  primaryDark: '#c2185b',
  softPink: '#ff69b4',
  black: '#000000',
  darkGray: '#1a1a1a',
  lightGray: '#f5f5f5',
  white: '#ffffff',
  mutedText: '#5a5a5a',
  // Quiet, structural icon gray — used for decorative/non-interactive icons
  // (empty-state glyphs, list-row markers) so brand pink is reserved for
  // things the user can actually tap. Keeps screens from feeling icon-noisy.
  iconMuted: '#98a2b3',
  inactiveDot: '#d9d9d9',
  pillBackground: '#f9eef4',
  authBackground: '#fdf3f6',
  inputBorder: '#f3d7e2',
  inputBackground: '#ffffff',
  // Soft hairline used for card outlines / dividers across list screens. Was
  // scattered as '#f0e6eb' / '#f3e6ed' / '#f0f0f0' literals before — tokenised
  // so every card reads the same.
  cardBorder: '#f0e6eb',
  success: '#16a34a',
  danger: '#dc2626',
  warning: '#f97316',
} as const;

export const Fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semiBold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extraBold: 'PlusJakartaSans_800ExtraBold',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

// Reusable elevation recipes. Spread into a card's style (`...Shadows.card`) so
// list rows/cards lift off the surface consistently instead of reading as flat
// outlines. Kept intentionally soft to stay in harmony with the brand.
export const Shadows = {
  card: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
} as const;
