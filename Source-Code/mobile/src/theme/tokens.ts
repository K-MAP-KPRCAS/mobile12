export const Colors = {
  primary: '#0F2A4A',       // Industrial Navy
  primaryLight: '#1E4370',
  accent: '#E67E22',        // Workshop Safety Amber
  accentLight: '#FDF2E9',
  background: '#F4F6F9',
  surface: '#FFFFFF',
  surfaceAlt: '#EEF2F6',
  border: '#D8E0EA',
  text: '#102033',
  textSecondary: '#54657A',
  textMuted: '#8595A8',
  success: '#16A34A',
  successBg: '#DCFCE7',
  warning: '#D97706',
  warningBg: '#FEF3C7',
  danger: '#DC2626',
  dangerBg: '#FEE2E2',
  info: '#2563EB',
  infoBg: '#DBEAFE',
  white: '#FFFFFF',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const Radii = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  full: 999,
} as const;

export const Typography = {
  h1: { fontSize: 24, fontWeight: '700' as const, color: Colors.text },
  h2: { fontSize: 20, fontWeight: '700' as const, color: Colors.text },
  h3: { fontSize: 16, fontWeight: '600' as const, color: Colors.text },
  body: { fontSize: 14, fontWeight: '400' as const, color: Colors.text },
  bodyBold: { fontSize: 14, fontWeight: '600' as const, color: Colors.text },
  caption: { fontSize: 12, fontWeight: '400' as const, color: Colors.textSecondary },
  label: { fontSize: 12, fontWeight: '600' as const, color: Colors.textSecondary },
};
