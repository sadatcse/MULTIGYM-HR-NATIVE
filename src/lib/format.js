// Business dates are "YYYY-MM-DD" strings in Dhaka time.
const DHAKA_OFFSET = 6 * 60 * 60 * 1000;

export const todayISO = () => new Date(Date.now() + DHAKA_OFFSET).toISOString().slice(0, 10);
export const monthISO = () => todayISO().slice(0, 7);

export const addDays = (iso, n) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export const shiftMonth = (month, n) => {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
};

export const daysBetween = (a, b) => (a && b && b >= a ? Math.round((new Date(b) - new Date(a)) / 86400000) + 1 : 0);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const fmtDate = (iso) => {
  if (!iso) return '—';
  const s = String(iso).slice(0, 10);
  const [y, m, d] = s.split('-').map(Number);
  if (!y) return iso;
  return `${String(d).padStart(2, '0')} ${MONTHS[m - 1]} ${y}`;
};

export const fmtShort = (iso) => {
  const [, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  return `${d} ${MONTHS[m - 1]}`;
};

export const weekday = (iso) => DAYS[new Date(`${String(iso).slice(0, 10)}T00:00:00Z`).getUTCDay()];

export const monthLabel = (month) => {
  const [y, m] = month.split('-').map(Number);
  return `${MONTHS_LONG[m - 1]} ${y}`;
};

export const fmtDateTime = (v) => {
  if (!v) return '—';
  const d = new Date(v);
  if (isNaN(d)) return String(v);
  const local = new Date(d.getTime() + DHAKA_OFFSET);
  const hh = local.getUTCHours();
  const mm = String(local.getUTCMinutes()).padStart(2, '0');
  return `${fmtDate(local.toISOString())} · ${((hh + 11) % 12) + 1}:${mm} ${hh < 12 ? 'AM' : 'PM'}`;
};

export const fmtMinutes = (m) => {
  const v = Math.round(Number(m) || 0);
  if (!v) return '—';
  const h = Math.floor(v / 60);
  return h ? `${h}h ${v % 60}m` : `${v}m`;
};

export const titleCase = (s = '') => String(s).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export const stripHtml = (html = '') =>
  String(html)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h\d)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();

export const greeting = () => {
  const h = new Date(Date.now() + DHAKA_OFFSET).getUTCHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};
