import { dayLabel, durationLabel, number } from '../constants/format.js';
import arabicFoods from './foods.js';

export const languages = { fr: 'Français', en: 'English', ar: 'العربية' };
const locales = { fr: 'fr-FR', en: 'en-US', ar: 'ar-EG' };

export function isLanguage(lang) {
  return Object.hasOwn(languages, lang);
}

// Numeric form values are serialized as ASCII decimals by the API.
// Never normalize user text, account names or credentials.
export function normalizeDigits(value) {
  return value.replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) & 15)).replaceAll('٫', '.');
}

export function translate(dict, lang, key, params) {
  if (typeof key !== 'string') return key;
  const line = lang === 'fr' || !Object.hasOwn(dict, key) ? key : (dict[key][lang === 'ar' ? 1 : 0] ?? key);
  if (!params) return line;
  return line.replace(/\{(\w+)\}/g, (all, name) =>
    Object.hasOwn(params, name) ? String(params[name]) : all,
  );
}

export function makeLocale(lang, dict) {
  const locale = locales[lang];
  return {
    lang,
    locale,
    rtl: lang === 'ar',
    direction: lang === 'ar' ? 'rtl' : 'ltr',
    t: (key, params) => translate(dict, lang, key, params),
    number: (value, digits) => number(value, digits, locale),
    dayLabel: (day) => dayLabel(day, locale),
    durationLabel: (minutes) => durationLabel(minutes, locale),
    foodLabel: (item) => {
      const name = item.display_name_fr || item.food_name_fr;
      const raw = item.name || item.food_name;
      if (item.source_reference?.startsWith('USDA ')) {
        if (lang === 'en') return raw || name;
        if (lang === 'ar' && Object.hasOwn(arabicFoods, name)) return arabicFoods[name];
      }
      return name || raw;
    },
  };
}
