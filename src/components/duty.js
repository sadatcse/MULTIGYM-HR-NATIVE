import { colors } from '../lib/theme';

// Roster duty types — labels/colors match the web roster planner.
export const DUTY = {
  morning: { label: 'Morning Shift', color: '#FBBF24', icon: 'sunny' },
  evening: { label: 'Evening Shift', color: '#818CF8', icon: 'moon' },
  full_day: { label: 'Full Day', color: colors.green, icon: 'time' },
  friday: { label: 'Friday Duty', color: '#2DD4BF', icon: 'star' },
  special: { label: 'Special Duty', color: '#F472B6', icon: 'sparkles' },
  opening: { label: 'Opening Duty', color: '#38BDF8', icon: 'key' },
  closing: { label: 'Closing Duty', color: '#A78BFA', icon: 'lock-closed' },
  night: { label: 'Night Shift', color: '#94A3B8', icon: 'cloudy-night' },
  off: { label: 'Day Off', color: colors.dim, icon: 'cafe' },
};
