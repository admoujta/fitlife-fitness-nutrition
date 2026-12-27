// Start Metro locally with EXPO_PUBLIC_API_URL=http://127.0.0.1:8054/api/.
// Use only an isolated Django database. This script creates a disposable account and workout.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { languages, makeLocale } from '../src/i18n/format.js';
import messages from '../src/i18n/messages.js';
import fitness from '../src/i18n/fitness.js';
import v4 from '../src/i18n/v4.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const api = 'http://127.0.0.1:8054/api/';
const web = 'http://127.0.0.1:' + (process.env.FITLIFE_QA_PORT || 8081);
const snapshots = process.env.FITLIFE_QA_SNAPSHOTS;
const noKey = 'IA indisponible pour ce compte.';
const dict = { ...messages, ...fitness, ...v4 };
const themes = ['dark', 'light', 'system'];
const labels = { dark: 'Sombre', light: 'Clair', system: 'Auto' };
const sizes = [
  [360, 800],
  [768, 1024],
  [1280, 820],
];
const matrix = Object.keys(languages).flatMap((lang, i) =>
  themes.map((theme, j) => {
    const [width, height] = sizes[(i + j) % sizes.length];
    return { lang, theme, width, height, ...makeLocale(lang, dict) };
  }),
);
const failures = [];
let checks = 0;
let current;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ reducedMotion: 'reduce', colorScheme: 'light' });
const page = await context.newPage();
page.setDefaultTimeout(7000);
page.setDefaultNavigationTimeout(60000);
page.on('pageerror', (e) => failures.push('Uncaught ' + e.name));
page.on('response', (r) => {
  if (r.url().startsWith(api) && r.status() >= 400)
    failures.push(new URL(r.url()).pathname + ' HTTP ' + r.status());
});
await page.route('**/*', (route) => {
  const url = route.request().url();
  if (url.startsWith(api + 'ai/') && !['GET', 'OPTIONS'].includes(route.request().method())) {
    failures.push('Unexpected AI write');
    return route.abort();
  }
  return url.startsWith(web + '/') || url.startsWith(api) || url.startsWith('data:')
    ? route.continue()
    : route.abort();
});
// Never open a real camera. Exercise the denied-permission fallback instead.
await page.addInitScript(() => {
  if (navigator.mediaDevices)
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException('Denied', 'NotAllowedError');
    };
});

const t = (key) => current.t(key);
const named = (role, name) => page.getByRole(role, { name, exact: true }).last();
const button = (key) => named('button', t(key)).click();
const tab = (key) => named('tab', t(key)).click();
const text = (key) => page.getByText(t(key), { exact: true }).last();
const wait = async (path) => {
  await page.waitForURL((url) => url.pathname.replace(/\/$/, '') === path);
  await page.waitForFunction((lang) => document.documentElement.lang === lang, current.lang);
};
async function viewport(item) {
  current = item;
  await page.setViewportSize({ width: item.width, height: item.height });
  await page.emulateMedia({ colorScheme: item.lang === 'ar' ? 'dark' : 'light', reducedMotion: 'reduce' });
}

async function check(path, marker, name = path.slice(1).replaceAll('/', '-') || 'welcome') {
  await wait(path);
  await text(marker).waitFor({ state: 'visible' });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  const { lang, width, direction, theme } = current;
  const issues = await page.evaluate(
    ({ direction, theme, lang }) => {
      const issues = [];
      if (
        document.documentElement.dir !== direction ||
        getComputedStyle(document.body).direction !== direction
      )
        issues.push('wrong document direction');
      if (document.documentElement.scrollWidth > innerWidth + 1) issues.push('page overflow');
      const dark = theme === 'dark' || (theme === 'system' && lang === 'ar');
      const bg = dark ? 'rgb(9, 11, 20)' : 'rgb(243, 244, 252)';
      const elements = Array.from(document.querySelectorAll('div'));
      const visible = (el) => el.getClientRects().length && !el.closest('[aria-hidden="true"]');
      if (!elements.some((el) => visible(el) && getComputedStyle(el).backgroundColor === bg))
        issues.push('theme background missing');
      const tabs = Array.from(document.querySelectorAll('[role=tab]')).filter(visible);
      if (
        tabs.length > 1 &&
        tabs[0].getBoundingClientRect().left > tabs.at(-1).getBoundingClientRect().left !==
          (direction === 'rtl')
      )
        issues.push('wrong tab direction');
      for (const el of elements) {
        if (!visible(el) || !Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim()))
          continue;
        const rect = el.getBoundingClientRect();
        if (!rect.width) continue;
        // Horizontal choice lists intentionally extend past the viewport.
        let scroller = false;
        for (let parent = el.parentElement; parent; parent = parent.parentElement) {
          if (['auto', 'scroll'].includes(getComputedStyle(parent).overflowX)) {
            scroller = true;
            break;
          }
        }
        const bounds = rect.left < -2 || rect.right > innerWidth + 2;
        const clipped =
          el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).textOverflow !== 'ellipsis';
        if (!scroller && (bounds || clipped)) issues.push('text overflow ' + el.innerText.slice(0, 55));
      }
      return [...new Set(issues)];
    },
    { direction, theme, lang },
  );
  const tag = [lang, theme, width, name].join('-');
  if (issues.length) {
    console.log(tag, issues);
    failures.push(...issues.map((issue) => tag + ' ' + issue));
  }
  if (snapshots) await page.screenshot({ path: join(snapshots, tag + '.png') });
  checks++;
}

async function guest(item) {
  await viewport(item);
  await page.evaluate(
    ({ lang, theme }) => {
      localStorage.setItem('fitlife.language.guest', lang);
      localStorage.setItem('fitlife.appearance', theme);
    },
    { lang: item.lang, theme: item.theme },
  );
  await page.goto(web + '/qa-404');
  await check('/qa-404', 'Page introuvable', '404');
  await button('Retour à l’accueil');
  await check('', 'Créer mon compte');
  await button('Créer mon compte');
  await check('/inscription', 'Confirmer le mot de passe');
  await button('Se connecter');
  await check('/connexion', 'Bon retour');
}

async function login() {
  const username = 'qa_' + randomUUID().replaceAll('-', '');
  const password = randomUUID();
  const created = await context.request.post(api + 'auth/register/', {
    data: { username, email: username + '@example.test', password, password_confirm: password },
  });
  assert.equal(created.status(), 201, 'Check isolated API registration');
  await page.getByLabel(t('Nom d’utilisateur'), { exact: true }).last().fill(username);
  await page.getByLabel(t('Mot de passe'), { exact: true }).last().fill(password);
  const [token] = await Promise.all([
    page.waitForResponse((r) => r.url() === api + 'auth/token/'),
    button('Se connecter'),
  ]);
  const { access } = await token.json();
  assert.ok(access, 'Check isolated API authentication');
  const headers = { Authorization: 'Bearer ' + access };
  const session = await context.request.post(api + 'workouts/sessions/', {
    headers,
    data: { title: 'QA FitLife' },
  });
  assert.equal(session.status(), 201, 'Check isolated API workout creation');
  const { id } = await session.json();
  const completed = await context.request.patch(api + 'workouts/sessions/' + id + '/', {
    headers,
    data: { status: 'completed' },
  });
  assert.equal(completed.status(), 200, 'Check isolated API workout completion');
  current = matrix[0];
  await wait('/accueil');
  await text('Performance').waitFor();
}

async function member(item) {
  await tab('Accueil');
  await button('Mon profil');
  await viewport(item);
  await named('button', languages[item.lang]).click();
  await wait('/profil');
  await button(labels[item.theme]);
  await check('/profil', 'Modifier mon profil');
  await button('Modifier mon profil');
  await check('/profil', 'Niveau sportif', 'edit-profile');
  await button('Fermer');
  await button('Notifications');
  await check('/notifications', 'Coucher');
  await button('Coucher');
  await check('/notifications', 'Activer le rappel', 'bedtime');
  await button('Fermer');
  await button('Retour');
  await wait('/profil');
  await button('Retour');
  await check('/accueil', 'Performance');
  await button('Sommeil');
  await check('/sommeil', 'Aucune nuit saisie sur cette période.');
  await button('Noter ma nuit');
  await check('/sommeil', 'Réveils nocturnes', 'sleep-editor');
  await button('Fermer');
  await button('Retour');
  await wait('/accueil');
  await tab('Coach');
  await check('/coach', noKey);
  await button('Construire mon programme');
  await check('/coach', 'Préparer la question', 'coach-planner');
  await button('Fermer');
  await button('Conversations');
  await check('/coach', 'Aucune conversation enregistrée.', 'coach-history');
  await button('Fermer');
  await tab('Nutrition');
  await check('/nutrition', 'Mes repas');
  await button('Ajouter un aliment');
  const apple = { fr: 'Pomme crue avec peau', en: 'Apple, raw, with skin', ar: 'تفاح نيئ بالقشر' };
  await page
    .getByLabel(t('Rechercher un aliment'), { exact: true })
    .last()
    .fill(apple[item.lang].slice(0, 4));
  await check('/nutrition', apple[item.lang], 'food-search');
  await button('Fermer');
  await button('Analyser une photo');
  await check('/vision', noKey);
  await button('Historique');
  await check('/vision', 'Aucune analyse enregistrée.', 'vision-history');
  await button('Fermer');
  await button('Retour');
  await wait('/nutrition');
  await button('Scanner');
  await check('/scanner', 'Code-barres');
  if (item.theme === 'dark') {
    await button('Activer la caméra');
    await page
      .getByText(
        /Caméra refusée|Caméra indisponible|Camera access denied|Camera unavailable|رُفض الوصول|الكاميرا غير متاحة/,
      )
      .last()
      .waitFor();
  }
  await button('Retour');
  await wait('/nutrition');
  await tab('Progression');
  await check('/progression', 'Jours actifs');
  await button('Hydratation');
  await check('/progression', 'Quantité personnalisée', 'water');
  await button('Poids');
  await check('/progression', 'Évolution du poids', 'weight');
  await button('Statistiques');
  await tab('Objectifs');
  await check('/objectifs', 'Valider mes objectifs');
  await tab('Entraînements');
  await check('/fitness', 'QA FitLife');
  await button('Explorer les exercices');
  await check('/fitness/exercices', 'Groupe musculaire');
  await button('Anatomie 3D');
  await button('Masquer l’anatomie');
  await page.goBack();
  await wait('/fitness');
  await button('Démarrer une séance');
  await check('/fitness/seance', 'Titre de la séance');
  await page.goBack();
  await wait('/fitness');
  await named('button', t('Ouvrir') + ' QA FitLife').click();
  await check('/fitness/detail', 'Supprimer la séance');
  await page.goBack();
  await wait('/fitness');
}

try {
  if (snapshots) await mkdir(snapshots, { recursive: true });
  await page.goto(web);
  await page.getByRole('button', { name: 'Français' }).waitFor({ timeout: 60000 });
  page.setDefaultNavigationTimeout(8000);
  for (const item of matrix) await guest(item);
  await login();
  // One authenticated run uses the same per-account limits as a real device.
  // Space the passes to stay below the server's 600 requests/minute budget.
  let next = Date.now();
  for (const item of matrix) {
    await page.waitForTimeout(Math.max(0, next - Date.now()));
    next = Date.now() + 10500;
    await member(item);
    console.log(item.lang, item.theme, item.width, checks, 'checks');
  }
  console.log(checks, 'screens or states inspected,', failures.length, 'issues');
  assert.deepEqual(failures, []);
} catch (error) {
  console.error(
    'Stopped at',
    current?.lang,
    current?.theme,
    new URL(page.url()).pathname,
    'after',
    checks,
    'checks',
  );
  if (snapshots) await page.screenshot({ path: join(snapshots, 'error.png') });
  // Keep raw Playwright errors private. They may contain request headers or field values.
  console.error('Failure type', error.name, 'issues', failures.length);
  process.exitCode = 1;
} finally {
  await browser.close();
}
