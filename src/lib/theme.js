import { Appearance, StyleSheet } from 'react-native';

// Two themes, picked from the phone's system setting (light / dark), both with
// the Multigym brand gold as the accent. `gold` is the accent for buttons,
// icons and highlights; `goldText` is the same accent tuned to be readable as
// text on the theme's background; `onGold` is text/icons on a gold fill.
// Status colours (green/red/amber/blue…) are the same in both themes.
const SHARED = {
  gold: '#E6BB60',
  goldLight: '#F0D494',
  goldDeep: '#B8862B',
  onGold: '#1C1A17',
  red: '#E5484D',
  green: '#16A34A',
  amber: '#D97706',
  blue: '#2563EB',
  purple: '#7C3AED',
  cyan: '#0891B2',
};

const LIGHT = {
  ...SHARED,
  scheme: 'light',
  bg: '#F8F6F1',
  bg2: '#F3F1EB',
  card: '#FFFFFF',
  cardHi: '#FBF5E6',
  border: '#ECE7DC',
  text: '#1C1A17',
  muted: '#6E6A61',
  dim: '#A29D92',
  slate: '#8C877C',
  goldText: '#9C7019',
  primarySoft: '#FBF1D9',
  screenTop: '#FCF1D8', // soft gold wash at the top of each screen
  heroA: '#FCEFD0',
  heroB: '#FEF8EA',
  authA: '#FBE9C2',
  authB: '#FDF6E6',
  tabBar: 'rgba(255,255,255,0.97)',
  shadow: '#8A6A1F',
  shadowOpacity: 0.08,
  overlay: 'rgba(28,26,23,0.45)',
};

const DARK = {
  ...SHARED,
  scheme: 'dark',
  bg: '#09090B',
  bg2: '#111114',
  card: '#18181B',
  cardHi: '#202024',
  border: '#2A2A30',
  text: '#F9FAFB',
  muted: '#A1A1AA',
  dim: '#71717A',
  slate: '#8A8A93',
  goldText: '#E6BB60',
  primarySoft: '#2A2412',
  screenTop: '#1A1508',
  heroA: '#3A2C0C',
  heroB: '#1D1708',
  authA: '#2A1F08',
  authB: '#0D0B06',
  tabBar: 'rgba(20,20,23,0.96)',
  shadow: '#000000',
  shadowOpacity: 0.35,
  overlay: 'rgba(0,0,0,0.65)',
};

const PALETTES = { light: LIGHT, dark: DARK };
const pick = (s) => (s === 'dark' ? 'dark' : 'light');
let current = pick(Appearance.getColorScheme());

// Live objects: their values are swapped in place by applyScheme(), so code
// that reads colors.x / font.x / statusColor.x while rendering gets the new theme.
export const colors = { ...PALETTES[current] };

export const shadow = {};
export const font = {};
export const statusColor = {};

function fill() {
  Object.assign(shadow, { shadowColor: colors.shadow, shadowOpacity: colors.shadowOpacity * 0.9, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 2 });
  Object.assign(font, {
    h1: { fontSize: 26, fontWeight: '800', color: colors.text, letterSpacing: -0.4 },
    h2: { fontSize: 20, fontWeight: '800', color: colors.text },
    h3: { fontSize: 16, fontWeight: '800', color: colors.text },
    body: { fontSize: 14, fontWeight: '500', color: colors.text },
    small: { fontSize: 12, fontWeight: '600', color: colors.muted },
    label: { fontSize: 11, fontWeight: '700', color: colors.muted, letterSpacing: 0.3 },
  });
  // Status → color for attendance, leave and notices.
  Object.assign(statusColor, {
    present: colors.green,
    late: colors.amber,
    half_day: colors.purple,
    absent: colors.red,
    leave: colors.blue,
    missing_punch: '#EA580C',
    weekend: colors.slate,
    holiday: colors.cyan,
    pending: colors.amber,
    pending_branch: colors.amber,
    pending_hr: colors.amber,
    pending_director: colors.purple,
    approved: colors.green,
    rejected: colors.red,
    cancelled: colors.slate,
    recommended: colors.green,
    partially_recommended: colors.amber,
    not_recommended: colors.red,
    partially_approved: colors.amber,
  });
}
fill();

export const currentScheme = () => current;

/** Switches every theme object to `scheme` ('light' | 'dark'). Returns true if it changed. */
export function applyScheme(scheme) {
  const next = pick(scheme);
  if (next === current) return false;
  current = next;
  Object.assign(colors, PALETTES[next]);
  fill();
  return true;
}

/**
 * StyleSheet that follows the theme: `factory` runs again (once per theme)
 * after a switch, so `styles.card` always has the current colours. Used
 * exactly like StyleSheet.create's result.
 */
export function createStyles(factory) {
  const cache = {};
  const sheet = () => (cache[current] ||= StyleSheet.create(factory()));
  return new Proxy({}, { get: (_, key) => sheet()[key], has: (_, key) => key in sheet(), ownKeys: () => Reflect.ownKeys(sheet()), getOwnPropertyDescriptor: (_, key) => ({ enumerable: true, configurable: true, value: sheet()[key] }) });
}

export const radius = { sm: 10, md: 16, lg: 22, xl: 28 };

export const statusLabel = {
  pending: 'Pending',
  pending_branch: 'Branch Verification',
  pending_hr: 'HR Verification',
  pending_director: 'Director Approval',
  half_day: 'Half Day',
  missing_punch: 'Missing Punch',
};
