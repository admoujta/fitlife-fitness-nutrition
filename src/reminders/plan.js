import { translate } from '../i18n/format.js';
import messages from '../i18n/messages.js';

export const types = {
  water: ['Hydratation', 'water', 'water', '10:00', 'Une pause pour boire un verre d’eau ?'],
  workout: ['Entraînement', 'barbell', 'fitness', '18:00', 'C’est le moment de préparer ta séance.'],
  breakfast: ['Petit-déjeuner', 'cafe', 'energy', '08:00', 'Pense à noter ton petit-déjeuner.'],
  lunch: ['Déjeuner', 'restaurant', 'energy', '12:30', 'Ajoute ton déjeuner au journal.'],
  dinner: ['Dîner', 'moon', 'primary', '19:30', 'Un instant pour enregistrer ton dîner.'],
  weight: ['Poids', 'scale', 'water', '07:30', 'Note ta nouvelle mesure pour suivre ta progression.'],
  bedtime: ['Coucher', 'bed', 'primary', '22:00', 'Prépare-toi pour une nuit de repos.'],
  goals: ['Objectifs du jour', 'flag', 'goals', '20:30', 'Fais le point sur tes objectifs de la journée.'],
};
export const days = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
export const prefix = 'fitlife.v3.';
export const channel = 'fitlife-local';

export function defaults(kind) {
  return {
    kind,
    enabled: false,
    local_time: types[kind][3],
    weekdays: kind === 'weight' ? [1] : [1, 2, 3, 4, 5, 6, 7],
  };
}

export function weekPlan(userId, rows, zone, lang = 'fr') {
  const result = new Map();
  for (const { kind, enabled, weekdays, local_time: time } of rows) {
    if (!enabled || !types[kind]) continue;
    const [title, , , , body] = types[kind];
    const [hour, minute] = time.split(':').map(Number);
    for (const day of weekdays) {
      // User preferences use ISO weekdays. Expo starts on Sunday.
      const identifier = prefix + [userId, kind, day, time, zone, lang].join('.');
      result.set(identifier, {
        identifier,
        content: {
          title: translate(messages, lang, title),
          body: translate(messages, lang, body),
          sound: 'default',
        },
        trigger: { weekday: (day % 7) + 1, hour, minute, channelId: channel },
      });
    }
  }
  return result;
}

export async function reconcile(driver, plan) {
  const current = await driver.list();
  const installed = new Set();
  const remove = new Set();
  for (const { identifier: id } of current) {
    if (!id.startsWith(prefix)) continue;
    if (!plan.has(id) || installed.has(id)) remove.add(id);
    installed.add(id);
  }
  for (const id of remove) {
    await driver.cancel(id);
    installed.delete(id);
  }
  for (const [id, entry] of plan) {
    if (!installed.has(id)) await driver.schedule(entry);
  }
}

// Only identifiers scheduled for the current member may open an internal screen.
export function destination(id, identifier) {
  const start = prefix + id + '.';
  if (!id || typeof identifier !== 'string' || !identifier.startsWith(start)) return null;
  const kind = identifier.slice(start.length).split('.')[0];
  if (['breakfast', 'lunch', 'dinner'].includes(kind)) {
    return { pathname: '/nutrition', params: { addRequest: kind } };
  }
  if (['water', 'weight'].includes(kind)) {
    return { pathname: '/progression', params: { section: kind } };
  }
  switch (kind) {
    case 'workout':
      return '/fitness';
    case 'goals':
      return '/objectifs';
    case 'bedtime':
      return '/sommeil';
    case 'test':
      return '/notifications';
    default:
      return null;
  }
}
