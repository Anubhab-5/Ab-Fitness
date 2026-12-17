// Uplift design tokens — one place for colour, type, radius and spacing.

export const colors = {
  ink: '#0B0D12',
  ink2: '#151821',
  ink3: '#20242F',
  inkLine: '#2A2F3C',
  bg: '#F3F4F7',
  card: '#FFFFFF',
  line: '#E6E8EE',
  text: '#0B0D12',
  muted: '#6B7280',
  faint: '#9AA1AE',
  lime: '#C8FF3D',
  limeDeep: '#8FCB00',
  limeSoft: '#F1FFD1',
  violet: '#7C5CFF',
  violetSoft: '#EEEAFF',
  blue: '#3B82F6',
  blueSoft: '#E6F0FF',
  green: '#16A34A',
  greenSoft: '#DCFCE7',
  amber: '#F59E0B',
  amberSoft: '#FEF3C7',
  red: '#EF4444',
  redSoft: '#FEE2E2',
  whatsapp: '#25D366',
  white: '#FFFFFF',
};

export const fontWeights = {
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
  extrabold: 800,
} as const;

export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 };
export const MAX_WIDTH = 760;

export type Tone = 'lime' | 'violet' | 'blue' | 'green' | 'amber' | 'red' | 'neutral' | 'dark';

export const toneColors: Record<Tone, { bg: string; fg: string }> = {
  lime: { bg: colors.limeSoft, fg: '#4D7000' },
  violet: { bg: colors.violetSoft, fg: colors.violet },
  blue: { bg: colors.blueSoft, fg: colors.blue },
  green: { bg: colors.greenSoft, fg: colors.green },
  amber: { bg: colors.amberSoft, fg: '#B45309' },
  red: { bg: colors.redSoft, fg: colors.red },
  neutral: { bg: '#EEF0F4', fg: colors.muted },
  dark: { bg: colors.ink3, fg: colors.white },
};

export const inr = (n: number) => '₹' + n.toLocaleString('en-IN');
export const compactInr = (n: number) =>
  n >= 100000 ? `₹${(n / 100000).toFixed(n >= 1000000 ? 1 : 2)}L` : n >= 1000 ? `₹${(n / 1000).toFixed(1)}k` : `₹${n}`;

export type Currency = 'INR' | 'AED';
export const money = (n: number, c: Currency = 'INR') => (c === 'AED' ? `AED ${n.toLocaleString('en-US')}` : inr(n));
export const compactMoney = (n: number, c: Currency = 'INR') => {
  if (c === 'INR') return compactInr(n);
  return n >= 1000000 ? `AED ${(n / 1000000).toFixed(2)}M` : n >= 1000 ? `AED ${(n / 1000).toFixed(1)}k` : `AED ${n}`;
};
