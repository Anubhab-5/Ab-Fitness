export const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const today = () => ymd(new Date());

export function addDays(dateStr: string, days: number) {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return ymd(d);
}

export function daysBetween(from: string, to: string) {
  return Math.round((new Date(to + 'T00:00:00').getTime() - new Date(from + 'T00:00:00').getTime()) / 86400000);
}

export const monthKey = (dateStr: string) => dateStr.slice(0, 7);

export function monthStart(offsetMonths = 0) {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + offsetMonths);
  return ymd(d);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const monthLabel = (key: string) => MONTHS[Number(key.slice(5, 7)) - 1];

export function prettyDate(dateStr: string) {
  const [y, m, d] = dateStr.slice(0, 10).split('-');
  return `${d} ${MONTHS[Number(m) - 1]} ${y}`;
}

export function nowTs() {
  const d = new Date();
  return `${today()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
}

export type MemberStatus = 'Active' | 'Due soon' | 'Overdue' | 'Expired' | 'Frozen';

export function memberStatus(m: { expiresAt: string; frozen: boolean }, planPrice: number, now = today()) {
  if (m.frozen) return { status: 'Frozen' as MemberStatus, due: 0, daysLeft: daysBetween(now, m.expiresAt) };
  const daysLeft = daysBetween(now, m.expiresAt);
  if (daysLeft < -30) return { status: 'Expired' as MemberStatus, due: 0, daysLeft };
  if (daysLeft < 0) return { status: 'Overdue' as MemberStatus, due: planPrice, daysLeft };
  if (daysLeft <= 7) return { status: 'Due soon' as MemberStatus, due: planPrice, daysLeft };
  return { status: 'Active' as MemberStatus, due: 0, daysLeft };
}
