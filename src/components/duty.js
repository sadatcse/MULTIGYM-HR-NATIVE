import { colors } from '../lib/theme';

// Roster duty types — labels/colors match the web roster planner.
export const DUTY = {
  morning: { label: 'Morning Shift', color: '#D97706', icon: 'sunny' },
  evening: { label: 'Evening Shift', color: '#4F46E5', icon: 'moon' },
  full_day: { label: 'Full Day', color: colors.green, icon: 'time' },
  friday: { label: 'Friday Duty', color: '#0D9488', icon: 'star' },
  special: { label: 'Special Duty', color: '#DB2777', icon: 'sparkles' },
  opening: { label: 'Opening Duty', color: '#0284C7', icon: 'key' },
  closing: { label: 'Closing Duty', color: '#7C3AED', icon: 'lock-closed' },
  night: { label: 'Night Shift', color: '#64748B', icon: 'cloudy-night' },
  off: { label: 'Day Off', color: colors.dim, icon: 'cafe' },
};
