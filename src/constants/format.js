export const todayUTC = () => new Date().toISOString().slice(0, 10);

export function shiftDay(day, days) {
  const date = new Date(day + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function dayLabel(day, locale = 'fr-FR') {
  return new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(day + 'T00:00:00Z'));
}

export function number(value, digits = 1, locale = 'fr-FR') {
  return value == null ? '—' : Number(value).toLocaleString(locale, { maximumFractionDigits: digits });
}

export function durationLabel(minutes, locale = 'fr-FR') {
  if (minutes == null) return '—';
  const rounded = Math.round(minutes);
  const [h, m] = locale.startsWith('ar') ? ['س', 'د'] : ['h', 'min'];
  const hours = rounded >= 60 ? number(Math.floor(rounded / 60), 0, locale) + ' ' + h + ' ' : '';
  return hours + number(rounded % 60, 0, locale) + ' ' + m;
}
