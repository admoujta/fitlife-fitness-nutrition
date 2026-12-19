export const COLORS = {
  primary: '#147D59',
  primaryDark: '#12372B',
  background: '#F2F7F4',
  white: '#FFFFFF',
  text: '#172B25',
  gray: '#64748B',
  border: '#E2EBE5',
  error: '#B42318',
};

export const SPACING = {
  small: 8,
  medium: 16,
  large: 24,
};

export const RADIUS = {
  small: 8,
  medium: 12,
  large: 20,
};

// Midnight Neon is isolated from the legacy account palette above.
export const gradients = {
  primary: ['#8755F0', '#6522CB'],
  fitness: ['#C4FF47', '#60ED99'],
  energy: ['#FF7849', '#FF4D9D'],
  water: ['#22D3EE', '#347BFA'],
  goals: ['#D72275', '#A21A71'],
};
export const lightTheme = {
  dark: false,
  background: '#F3F4FC',
  surface: '#FFFFFF',
  surfaceAlt: '#EBEDF8',
  text: '#151831',
  muted: '#515C76',
  border: '#DADEEE',
  primary: '#6D28D9',
  primaryDark: '#482180',
  primarySoft: '#EDE7FF',
  onPrimary: '#FFFFFF',
  fitness: '#447305',
  goals: '#B41362',
  energy: '#BC4311',
  water: '#007490',
  error: '#B42338',
  errorSoft: '#FFE7EC',
  success: '#077450',
  protein: '#6D28D9',
  carbs: '#BC4311',
  fat: '#007490',
  track: '#DFE3F2',
  glass: '#FFFFFFEC',
  hero: ['#FDFBFF', '#EDE9FF', '#FFFFFF'],
};
export const darkTheme = {
  dark: true,
  background: '#090B14',
  surface: '#15192B',
  surfaceAlt: '#1D2238',
  text: '#F8FAFC',
  muted: '#A1AEC5',
  border: '#293149',
  primary: '#B49AFF',
  primaryDark: '#E9E0FF',
  primarySoft: '#2A204B',
  onPrimary: '#FFFFFF',
  fitness: '#C4FF47',
  energy: '#FF7849',
  water: '#22D3EE',
  goals: '#FF4D9D',
  error: '#FF879D',
  errorSoft: '#412034',
  success: '#34D399',
  protein: '#B49AFF',
  carbs: '#FF7849',
  fat: '#22D3EE',
  track: '#303751',
  glass: '#15192BEB',
  hero: ['#2D2051', '#181B32', '#101422'],
};
export const motion = { press: 120, enter: 320, stats: 680, switch: 230 };
export const SPACE = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, section: 32 };
export const CORNER = { input: 15, card: 23, pill: 999 };
export const TYPE = {
  display: { fontSize: 32, fontWeight: '800', letterSpacing: -1.25, lineHeight: 41 },
  title: { fontSize: 25, fontWeight: '800', letterSpacing: -0.8, lineHeight: 32 },
  section: { fontSize: 18, fontWeight: '800', letterSpacing: -0.45, lineHeight: 24 },
  body: { fontSize: 15, fontWeight: '500', lineHeight: 22 },
  label: { fontSize: 13, fontWeight: '700', lineHeight: 18 },
  small: { fontSize: 12, fontWeight: '500', lineHeight: 17 },
  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.45,
    lineHeight: 16,
    textTransform: 'uppercase',
  },
  metric: {
    fontSize: 25,
    fontWeight: '800',
    letterSpacing: -0.9,
    lineHeight: 32,
    fontVariant: ['tabular-nums'],
  },
};
