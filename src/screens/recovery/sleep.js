export function localDay(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

export function sleepMinutes(bed, wake) {
  function minutes(time) {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return NaN;
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
  }
  return (minutes(wake) - minutes(bed) + 1440) % 1440 || null;
}
export function sleepPayload({ date, bedtime, wake_time, quality, awakenings, notes }, today = localDay()) {
  if (
    !/^\d{4}-\d\d-\d\d$/.test(date) ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date ||
    date > today ||
    !sleepMinutes(bedtime, wake_time) ||
    !quality ||
    !/^\d{1,2}$|^100$/.test(awakenings)
  )
    return null;
  return { bedtime, wake_time, quality, awakenings: Number(awakenings), notes: notes.trim() };
}
