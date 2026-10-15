// Brand palette shared with the web admin panel (Multigym black + gold + red).
export const colors = {
  bg: '#09090B',
  bg2: '#111114',
  card: '#18181B',
  cardHi: '#202024',
  border: '#2A2A30',
  text: '#F9FAFB',
  muted: '#A1A1AA',
  dim: '#71717A',
  gold: '#E6BB60',
  goldLight: '#F0D494',
  red: '#FF1818',
  green: '#10B981',
  amber: '#F59E0B',
  blue: '#3B82F6',
  purple: '#A855F7',
  cyan: '#06B6D4',
  slate: '#71717A',
};

export const radius = { sm: 10, md: 16, lg: 22, xl: 28 };

export const font = {
  h1: { fontSize: 28, fontWeight: '900', color: colors.text, letterSpacing: -0.5 },
  h2: { fontSize: 20, fontWeight: '900', color: colors.text },
  h3: { fontSize: 16, fontWeight: '800', color: colors.text },
  body: { fontSize: 14, fontWeight: '500', color: colors.text },
  small: { fontSize: 12, fontWeight: '600', color: colors.muted },
  label: { fontSize: 10, fontWeight: '900', color: colors.muted, letterSpacing: 1, textTransform: 'uppercase' },
};

// Status → color for attendance, leave and notices.
export const statusColor = {
  present: colors.green,
  late: colors.amber,
  half_day: colors.purple,
  absent: colors.red,
  leave: colors.blue,
  missing_punch: '#F97316',
  weekend: colors.slate,
  holiday: colors.cyan,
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
};

export const statusLabel = {
  pending_branch: 'Branch Verification',
  pending_hr: 'HR Verification',
  pending_director: 'Director Approval',
  half_day: 'Half Day',
  missing_punch: 'Missing Punch',
};
