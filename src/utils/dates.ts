const DAY_NAMES_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function fromDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function getTodayKey(now: Date = new Date()): string {
  return toDateKey(now);
}

export function addDays(dateKey: string, delta: number): string {
  const date = fromDateKey(dateKey);
  date.setDate(date.getDate() + delta);
  return toDateKey(date);
}

export function getDayOfWeek(dateKey: string): number {
  return fromDateKey(dateKey).getDay(); // 0=Sun..6=Sat
}

export function getDayNameShort(dayIndex: number): string {
  return DAY_NAMES_SHORT[((dayIndex % 7) + 7) % 7];
}

export function getDayInitial(dayIndex: number): string {
  return DAY_INITIALS[((dayIndex % 7) + 7) % 7];
}

export function formatShortDate(dateKey: string): string {
  const d = fromDateKey(dateKey);
  return `${MONTH_SHORT[d.getMonth()]} ${d.getDate()}`;
}

export function formatDateHeading(dateKey: string, todayKey: string = getTodayKey()): string {
  if (dateKey === todayKey) {
    const d = fromDateKey(dateKey);
    return `Today · ${DAY_NAMES_SHORT[d.getDay()]}, ${MONTH_SHORT[d.getMonth()]} ${d.getDate()}`;
  }
  if (dateKey === addDays(todayKey, -1)) {
    const d = fromDateKey(dateKey);
    return `Yesterday · ${DAY_NAMES_SHORT[d.getDay()]}, ${MONTH_SHORT[d.getMonth()]} ${d.getDate()}`;
  }
  if (dateKey === addDays(todayKey, 1)) {
    const d = fromDateKey(dateKey);
    return `Tomorrow · ${DAY_NAMES_SHORT[d.getDay()]}, ${MONTH_SHORT[d.getMonth()]} ${d.getDate()}`;
  }
  const d = fromDateKey(dateKey);
  return `${DAY_NAMES_SHORT[d.getDay()]}, ${MONTH_LONG[d.getMonth()]} ${d.getDate()}`;
}

export function getWeekDates(anchorDateKey: string): string[] {
  const d = fromDateKey(anchorDateKey);
  const dow = d.getDay(); // 0=Sun
  const diffToMonday = dow === 0 ? -6 : 1 - dow;
  const monday = new Date(d);
  monday.setDate(d.getDate() + diffToMonday);
  return Array.from({ length: 7 }, (_, i) => {
    const item = new Date(monday);
    item.setDate(monday.getDate() + i);
    return toDateKey(item);
  });
}

export function getLastNDates(endDateKey: string, count: number): string[] {
  const dates: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    dates.push(addDays(endDateKey, -i));
  }
  return dates;
}

export function parseTimeToMinutes(hhmm: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return 0;
  const h = Math.min(23, Math.max(0, Number(match[1])));
  const m = Math.min(59, Math.max(0, Number(match[2])));
  return h * 60 + m;
}

export function minutesToHHMM(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTime12h(hhmm: string): string {
  const total = parseTimeToMinutes(hhmm);
  const h24 = Math.floor(total / 60);
  const m = total % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatDuration(minutes: number): string {
  const rounded = Math.max(0, Math.round(minutes));
  if (rounded < 60) return `${rounded}m`;
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function getBlockDurationMinutes(startTime: string, endTime: string): number {
  return Math.max(0, parseTimeToMinutes(endTime) - parseTimeToMinutes(startTime));
}
