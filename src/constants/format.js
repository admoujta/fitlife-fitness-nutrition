export const todayUTC = () => new Date().toISOString().slice(0, 10);

export function shiftDay(day, days) {
  const date = new Date(day + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function dayLabel(day) {
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(day + 'T00:00:00Z'));
}

export function number(value, digits = 1) {
  return value == null ? '—' : Number(value).toLocaleString('fr-FR', { maximumFractionDigits: digits });
}

export function durationLabel(minutes) {
  if (minutes == null) return '—';
  const rounded = Math.round(minutes);
  return rounded >= 60 ? `${Math.floor(rounded / 60)} h ${rounded % 60} min` : `${rounded} min`;
}
