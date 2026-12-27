// Local Web integration test. Setup and safeguards are in docs/ai.md.
import core from '../src/i18n/messages.js';
import v4 from '../src/i18n/v4.js';
import fitness from '../src/i18n/fitness.js';
import { makeLocale } from '../src/i18n/format.js';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';
import { createInterface } from 'node:readline';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = resolve(process.argv[2] || 'dist');
const origin = 'https://local.example';
const username = 'qa_' + randomUUID().slice(0, 8);
const password = randomUUID();
let stage = 'PostgreSQL local';
const local = process.argv[3] === '--ollama-live';
if (local) assert.ok(process.env.FITLIFE_QA_PHOTO, 'Use a public meal photo for this test');
const personal = local || process.argv[3] === '--mock-personal';
const gemini = process.argv[3] === '--gemini';
const history = process.argv[3] === '--history';
const language = gemini || history ? process.argv[4] || 'fr' : 'fr';
const { t, number } = makeLocale(language, { ...core, ...fitness, ...v4 });
const server = spawn(
  'backend/.venv/bin/python',
  ['scripts/ai_web_server.py', ...(history || gemini || personal ? [process.argv[3]] : [])],
  {
    stdio: ['pipe', 'pipe', 'ignore'],
  },
);
const exit = once(server, 'exit');
let browser, context, page;
const resumeAnswer = Promise.withResolvers();

try {
  const lines = createInterface({ input: server.stdout });
  const [port] = await Promise.race([once(lines, 'line'), exit]);
  assert.match(port, /^\d+$/);
  const base = 'http://127.0.0.1:' + port;
  const account = { username, email: username + '@example.org', password, password_confirm: password };
  stage = 'Inscription locale';
  const signup = await fetch(base + '/api/auth/register/', {
    method: 'POST',
    body: JSON.stringify(account),
    redirect: 'error',
    headers: { 'Content-Type': 'application/json' },
  });
  assert.equal(signup.status, 201);

  stage = 'Chrome';
  browser = await chromium.launch({ channel: 'chrome' });
  context = await browser.newContext({
    viewport: { width: 393, height: 852 },
    reducedMotion: 'reduce',
    hasTouch: history,
    serviceWorkers: 'block',
  });
  page = await context.newPage();
  page.setDefaultTimeout(12000);
  const sends = [],
    photos = [],
    confirmations = [],
    errors = [];
  let auth;
  page.on('pageerror', () => errors.push('page'));
  await page.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    try {
      if (url.origin !== origin) {
        errors.push('external');
        return await route.abort();
      }
      if (!path.startsWith('/api/')) {
        const file = resolve(root, path === '/' ? 'index.html' : '.' + path);
        assert.ok(file.startsWith(root + sep));
        return await route.fulfill({ path: file });
      }
      if (request.method() === 'POST') {
        if (path.endsWith('/messages/')) {
          sends.push(request.postDataJSON());
          if (personal && !local) await resumeAnswer.promise;
          if (!gemini && !personal && sends.length === 1) return await route.abort('internetdisconnected');
          if (!gemini && !personal && sends.length === 2) return await route.fulfill({ status: 429, json: {} });
        }
        if (path === '/api/ai/vision/') photos.push(request.postDataJSON());
        if (path.endsWith('/confirm/')) confirmations.push(request.postDataJSON());
      }
      const response = await route.fetch({ url: base + path + url.search, maxRedirects: 0, timeout: local ? 100000 : 30000 });
      // Lose the first successful reply *after* Django has committed the pair.
      if (!personal && !gemini && path.endsWith('/messages/') && request.method() === 'POST'
        && sends.length === 4 && response.status() === 201) {
        return await route.abort('internetdisconnected');
      }
      if (!personal && !gemini && path.endsWith('/confirm/')) {
        if (confirmations.length === 1 && response.status() === 201) return await route.abort('internetdisconnected');
        if (confirmations.length === 2 && response.status() === 409) return await route.fulfill({ response });
      }
      if (path === '/api/auth/token/') {
        auth = (await response.json()).access;
        if (language !== 'fr') {
          const preference = await fetch(base + '/api/preferences/', {
            method: 'PATCH',
            headers: { Authorization: 'Bearer ' + auth, 'Content-Type': 'application/json' },
            body: JSON.stringify({ language }),
            redirect: 'error',
          });
          assert.equal(preference.status, 200);
        }
      }
      if (response.status() >= 400 && !(path.endsWith('/messages/') && response.status() === 504)) {
        errors.push('HTTP ' + response.status());
      }
      await route.fulfill({ response });
    } catch {
      errors.push('transport');
      await route.abort().catch(() => {});
    }
  });

  const get = async (path) => {
    const response = await fetch(base + '/api/' + path, {
      headers: { Authorization: 'Bearer ' + auth },
      redirect: 'error',
    });
    assert.equal(response.status, 200);
    return response.json();
  };
  const control = (name, role = 'button') => page.getByRole(role, { name, exact: true }).last();
  const click = (name, role) => control(name, role).click();
  const field = (name) => page.getByLabel(name, { exact: true });
  const wait = (text) => page.getByText(text, { exact: true }).last().waitFor({ state: 'visible' });
  const select = async (label) => {
    const chosen = page.waitForEvent('filechooser');
    await click(label);
    await (await chosen).setFiles(process.env.FITLIFE_QA_PHOTO || 'assets/brand/icon.png');
    await wait('Retirer la photo');
  };

  stage = 'Authentification';
  await page.goto(origin);
  await click('Se connecter');
  await field('Nom d’utilisateur').last().fill(username);
  await field('Mot de passe').last().fill(password);
  await click('Se connecter');
  await wait(t('Performance'));
  if (history) {
    stage = 'Historique long · ' + language;
    await page.setViewportSize({ width: 320, height: 568 });
    await click(t('Coach'), 'tab');
    await click(t('Conversations'));
    await page.getByText('QA History').last().click();
    stage = 'Dernier message · ' + language;
    await wait(/^QA103 /);
    assert.equal(await page.locator('html').getAttribute('dir'), language === 'ar' ? 'rtl' : 'ltr');
    const input = field(t('Message'));
    await input.fill('Test\nاختبار\nEssai\nTest\nاختبار\nEssai');
    await page.setViewportSize({ width: 320, height: 430 });
    const box = await input.boundingBox();
    const send = await control(t('Envoyer')).boundingBox();
    assert.ok(box && send && box.height <= 110);
    for (const item of [box, send]) {
      assert.ok(item.x >= 0 && item.x + item.width <= 320 && item.y >= 0 && item.y + item.height <= 430);
    }
    await page.setViewportSize({ width: 320, height: 568 });
    stage = 'Pagination historique · ' + language;
    await click(t('Voir plus'));
    stage = 'Plus ancien message · ' + language;
    await wait(/^QA0 /);
    assert.deepEqual(errors, []);
    console.log(language, 'historique OK · 104 messages, réponses longues, petit écran');
    stage = 'Catalogue compact · ' + language;
    await click(t('Entraînements'), 'tab');
    await click(t('Explorer les exercices'));
    await wait(t('Groupe musculaire'));
    await field(t('Rechercher un exercice')).fill('Squat');
    await page.getByText(t('Squat'), { exact: true }).last().click();
    await wait(t('À éviter'));
    await click(t('Voir le mouvement'));
    await wait(t('Animations réduites · utilise les phases.'));
    assert.equal(await control(t('Démonstration')).count(), 0);
    await click(t('Phase suivante'));
    await wait(t('Descente'));
    stage = 'Manipulation anatomique · ' + language;
    const before = page.url();
    await click(t('Plein écran'));
    const canvas = page.getByTestId('anatomy-stage').last();
    const reading = page.getByText(/° · /).last();
    const home = await reading.innerText();
    const touch = await context.newCDPSession(page);
    async function swipe(dx, dy) {
      await canvas.scrollIntoViewIfNeeded();
      const box = await canvas.boundingBox();
      const x = box.x + box.width / 2 - dx / 2, y = box.y + box.height / 2 - dy / 2;
      for (let i = 0; i <= 10; i++) {
        await touch.send('Input.dispatchTouchEvent', {
          type: i ? 'touchMove' : 'touchStart',
          touchPoints: [{ x: x + dx * i / 10, y: y + dy * i / 10 }],
        });
      }
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    await swipe(94, 4);
    assert.notEqual(await reading.innerText(), home);
    await click(t('Recentrer'));
    assert.equal(await reading.innerText(), home);
    await click(t('Vue arrière'));
    assert.ok((await reading.innerText()).includes(number(180) + '°'));
    await click(t('Vue avant'));
    await click(t('Agrandir'));
    assert.ok((await reading.innerText()).includes(number(1.5, 1) + '×'));
    const shape = canvas.locator('path').first();
    const previous = await shape.getAttribute('d');
    await click(t('Déplacer'));
    await swipe(0, -65);
    assert.notEqual(await shape.getAttribute('d'), previous);
    await click(t('Réduire'));
    await click(t('Schéma 2D'));
    await canvas.waitFor({ state: 'hidden' });
    await click(t('Phase précédente'));
    await wait(t('Départ'));
    await click(t('Anatomie 3D'));
    await click(t('Quitter le plein écran'));
    await canvas.scrollIntoViewIfNeeded();
    const front = await reading.innerText();
    const top = (await canvas.boundingBox()).y;
    await swipe(1, -75);
    await page.waitForFunction(
      (y) => document.querySelector('[data-testid="anatomy-stage"]').getBoundingClientRect().top < y - 12,
      top,
    );
    assert.equal(await reading.innerText(), front);
    assert.equal(page.url(), before);
    await touch.detach();
    await click(t('Masquer la démonstration'));
    const create = control(t('Utiliser dans une nouvelle séance'));
    await create.scrollIntoViewIfNeeded();
    const bounds = await create.boundingBox();
    assert.ok(bounds && bounds.y >= 0 && bounds.y + bounds.height <= 568);
    await click(t('Fermer'));
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await field(t('Rechercher un exercice')).fill('Hammer Curl');
    await page.getByText(t('Curl marteau'), { exact: true }).last().click();
    await click(t('Voir le mouvement'));
    for (const rate of [0.5, 1, 1.5]) await click(t('Vitesse {rate}×', { rate: number(rate, 1) }));
    await click(t('Désactiver la répétition'));
    await click(t('Démonstration'));
    await click(t('Pause'));
    await click(t('Démonstration'));
    await control(t('Démonstration')).waitFor();
    await click(t('Activer la répétition'));
    await click(t('Masquer la démonstration'));
    await click(t('Fermer'));
    assert.deepEqual(errors, []);
    console.log(language, 'fitness OK · squat, gestes, plein écran, 2D, défilement et curl');
    if (process.env.FITLIFE_QA_ALL_MOTIONS === '1') {
      const catalogue = await get('workouts/exercises/');
      assert.equal(catalogue.length, 39);
      await page.setViewportSize({ width: 393, height: 852 });
      for (const entry of catalogue) {
        stage = 'Démonstration · ' + entry.name;
        await field(t('Rechercher un exercice')).fill(entry.name);
        await page.getByText(t(entry.display_name_fr || entry.name), { exact: true }).last().click();
        await click(t('Voir le mouvement'));
        await click(t('Plein écran'));
        const count = await canvas.locator('path').count();
        assert.ok(count > 10, entry.name);
        const snapshot = () => canvas.locator('svg').innerHTML();
        const first = await snapshot();
        await click(t('Phase suivante'));
        assert.notEqual(await snapshot(), first, entry.name);
        await click(t('Quitter le plein écran'));
        await click(t('Fermer'));
        assert.deepEqual(errors, []);
        console.log('OK', entry.name);
      }
    }
  } else if (personal) {
    stage = local ? 'Ollama · programme' : 'Gemini simulé · consentement et programme';
    await click('Coach', 'tab');
    await wait(/20 demandes restantes/);
    await click('Construire mon programme');
    await click('1');
    await click('Préparer la question');
    const consent = page.getByRole('checkbox', { name: local ? /Ollama/ : /Google Gemini/ });
    assert.ok(await control('Envoyer').isDisabled());
    await consent.click();
    const generated = local && page.waitForResponse(
      (response) => response.url().endsWith('/messages/') && response.request().method() === 'POST',
      { timeout: 105000 },
    );
    const draft = await field('Message').inputValue();
    await click('Envoyer');
    if (!local) {
      await wait('Réponse en cours…');
      await wait(draft);
      assert.ok(await control('Envoyer').isDisabled());
      resumeAnswer.resolve();
    }
    if (local) assert.equal((await generated).status(), 201);
    await wait(local ? 'Planifier ces séances' : 'Quelle récupération ?');
    assert.equal(sends.length, 1);
    assert.ok((local ? sends[0].local_inference : sends[0].google_paid) && sends[0].consent && !sends[0].share_context);
    assert.deepEqual(sends[0].plan, {days: 1, equipment: 'bodyweight'});
    stage = 'Planification et démarrage';
    await click('Planifier ces séances');
    await click('Confirmer et enregistrer');
    await wait('Programme planifié');
    assert.equal((await get('workouts/sessions/')).count, 0);
    await click('Mes programmes');
    await click('Démarrer');
    await wait('Démarrer la séance ?');
    await click('Démarrer');
    await wait('Séance en cours');
    const workouts = await get('workouts/sessions/');
    assert.equal(workouts.count, 1);
    assert.deepEqual(workouts.results[0].sets, []);
    stage = local ? 'Ollama · Vision' : 'Google Gemini simulé · photo privée';
    await click('Nutrition', 'tab');
    await click('Analyser une photo');
    await select('Choisir dans la galerie');
    assert.ok(await control('Analyser').isDisabled());
    await page.getByRole('checkbox', { name: local ? /Ollama/ : /Google Gemini/ }).click();
    const detected = local && page.waitForResponse(
      (response) => response.url().endsWith('/ai/vision/') && response.request().method() === 'POST',
      { timeout: 105000 },
    );
    await click('Analyser');
    if (local) assert.equal((await detected).status(), 201);
    await wait(local ? /Estimation IA/ : /Estimation IA.*Faible/);
    assert.equal(photos.length, 1);
    assert.ok((local ? photos[0].local_inference : photos[0].google_paid) && photos[0].consent);
    assert.equal((await get('nutrition/entries/')).length, 0);
    if (local) {
      stage = 'Confirmation puis nouvelle session';
      assert.ok(!photos[0].google_paid && !sends[0].google_paid);
      const count = await field('Portion (g)').count();
      assert.ok(count >= 1);
      await field('Portion (g)').first().fill('123');
      await click('Ajouter au journal');
      await click('Confirmer');
      await wait('Analyse ajoutée au journal.');
      const previous = auth;
      const login = await fetch(base + '/api/auth/token/', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        redirect: 'error', body: JSON.stringify({ username, password }),
      });
      assert.equal(login.status, 200);
      auth = (await login.json()).access;
      assert.notEqual(previous, auth);
      const entries = await get('nutrition/entries/');
      assert.equal(entries.length, count);
      assert.ok(entries.some((item) => Number(item.quantity_grams) === 123 && item.source_reference.startsWith('ai:')));
      console.log('Ollama local OK · consentement, plan, séance, photo, correction, confirmation et relecture', count);
    } else console.log('Gemini personnel simulé OK · consentement, planification, séance, photo');
    assert.deepEqual(errors, []);
  } else if (gemini) {
    stage = 'Questions de démonstration';
    await click(t('Coach'), 'tab');
    await wait(t('Démo gratuite · Google Gemini'));
    assert.equal(await page.locator('html').getAttribute('dir'), language === 'ar' ? 'rtl' : 'ltr');
    const accept = page.getByRole('checkbox', { name: /Google/ });
    assert.equal(await field(t('Message')).count(), 0);
    assert.equal(await page.getByText(/OpenAI|Partager mon niveau/).count(), 0);
    const { prompts } = await get('ai/status/');
    await click(prompts.plan[language]);
    assert.ok(await control(t('Envoyer')).isDisabled());
    await accept.click();
    await click(t('Envoyer'));
    await wait(/(?:Squat|قرفصاء) · 2 × 5/);
    stage = 'Question de suivi';
    await click(prompts.short[language]);
    assert.ok(await control(t('Envoyer')).isDisabled());
    await accept.click();
    await click(t('Envoyer'));
    await page
      .getByText(/(?:Squat|قرفصاء) · 2 × 5/)
      .nth(1)
      .waitFor();
    const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
    for (const send of sends) assert.match(send.request_id, uuid);
    assert.notEqual(sends[0].request_id, sends[1].request_id);
    assert.deepEqual(
      sends,
      ['plan', 'short'].map((prompt, i) => ({ prompt, language, consent: true, google_demo: true, request_id: sends[i].request_id })),
    );
    stage = 'Photo publique';
    await click(t('Nutrition'), 'tab');
    await click(t('Analyser une photo'));
    await click(t('Voir la photo de démonstration'));
    stage = 'Aperçu public · ' + language;
    await wait(t('Photo publique redimensionnée'));
    assert.equal(await page.getByText(/OpenAI|Prendre une photo|Choisir dans la galerie/).count(), 0);
    assert.ok(await control(t('Analyser')).isDisabled());
    assert.equal(photos.length, 0);
    await accept.click();
    await click(t('Analyser'));
    stage = 'Analyse publique · ' + language;
    await wait(new RegExp(t('Estimation IA') + '.*' + t('Faible')));
    assert.match(photos[0].request_id, uuid);
    assert.deepEqual(photos, [{ language, google_demo: true, consent: true, sample: 'apple', request_id: photos[0].request_id }]);
    assert.equal((await get('nutrition/entries/')).length, 0);
    assert.deepEqual(errors, []);
    console.log(
      language,
      'Gemini OK · questions, suivi, consentements, photo publique et aucune écriture au journal',
    );
  } else {
    stage = 'Coach sans clé';
    await click('Coach', 'tab');
    await wait('IA indisponible pour ce compte.');
    assert.equal(await page.getByText(/OpenAI|Google Gemini/).count(), 0);
    await click('Construire mon programme');
    await click('Haltères');
    await click('Préparer la question');
    assert.ok(await control('Envoyer').isDisabled());
    await click('Actualiser');
    await wait(/20 demandes restantes/);
    stage = 'Consentement Coach';
    assert.ok(await control('Envoyer').isDisabled());
    assert.equal(sends.length, 0);
    const share = page.getByRole('checkbox', { name: /Partager mon niveau/ });
    const consent = page.getByRole('checkbox', { name: /Autoriser OpenAI/ });
    await share.click();
    assert.equal(await share.isChecked(), true);
    assert.ok(await control('Envoyer').isDisabled());
    await consent.click();
    const question = await field('Message').inputValue();
    assert.match(question, /Haltères/);
    for (const message of [
      'Connexion indisponible. Vérifie le réseau puis réessaie.',
      'Limite de requêtes atteinte. Réessaie plus tard.',
      'Le serveur met trop de temps à répondre.',
      'Connexion indisponible. Vérifie le réseau puis réessaie.',
    ]) {
      stage = 'Reprise après ' + message;
      await click(sends.length ? 'Réessayer' : 'Envoyer');
      await wait(message);
      assert.equal(await field('Message').inputValue(), question);
    }
    stage = 'Programme validé';
    await click('Envoyer');
    await wait(/Squat · 2 × 5/);

    assert.equal(await share.isChecked(), false);
    assert.equal(sends.length, 5);
    assert.ok(sends[0].request_id);
    assert.equal(new Set(sends.map(row => row.request_id)).size, 1);
    const [thread] = await get('ai/conversations/');
    assert.equal((await get('ai/conversations/' + thread.id + '/messages/')).length, 2);
    assert.equal((await get('ai/status/')).remaining, 18);
    await wait(/18 demandes restantes/);
    assert.ok(sends.every((send) => send.share_context && send.consent));
    stage = 'Deuxième conversation';
    await click('Nouvelle conversation');
    await field('Message').fill('Conseils de récupération');
    assert.ok(await control('Envoyer').isDisabled());
    await consent.click();
    await click('Envoyer');
    await wait(/Si tu manques d’énergie/);
    assert.equal(sends[5].share_context, false);
    assert.equal((await get('ai/conversations/')).length, 2);
    stage = 'Historique privé';
    await click('Conversations');
    await page
      .getByText(/^Conversation du /)
      .last()
      .click();
    await wait(/Squat · 2 × 5/);
    assert.equal(await consent.isChecked(), false);
    console.log('Coach OK · absence de clé, consentement, panne, quota, délai, reprise et historique');

    stage = 'Aperçu caméra Web';
    await click('Nutrition', 'tab');
    await click('Analyser une photo');
    await select('Prendre une photo');
    assert.ok(await control('Analyser').isDisabled());
    await click('Retirer la photo');
    assert.equal(photos.length, 0);
    stage = 'Galerie et consentement';
    await select('Choisir dans la galerie');
    const photoConsent = page.getByRole('checkbox', { name: /envoi de cette photo/ });
    await photoConsent.click();
    await photoConsent.click();
    assert.ok(await control('Analyser').isDisabled());
    assert.equal(photos.length, 0);
    await photoConsent.click();
    await click('Analyser');
    await wait(/Estimation IA.*Faible/);
    assert.equal(photos.length, 1);
    await wait(/16 demandes restantes/);
    assert.ok(photos[0].consent && photos[0].image.startsWith('/9j/') && photos[0].image.length <= 2000000);
    assert.equal((await get('nutrition/entries/')).length, 0);
    stage = 'Modification et catalogue';
    assert.equal(await field('Portion (g)').count(), 2);
    await field('Aliment').first().fill('Pomme cuite');
    await field('Portion (g)').first().fill('0');
    await wait('Vérifie les valeurs saisies.');
    await field('Portion (g)').first().fill('130,5');
    await field('kcal').first().fill('62');
    await click('Remplacer par un aliment du catalogue');
    await field('Aliment').last().fill('Banane');
    await click('Rechercher');
    await page.getByText('Banane crue', { exact: true }).last().click();
    await wait('USDA');
    stage = 'Refus de confirmation';
    await click('Ajouter au journal');
    await click('Annuler');
    assert.equal(confirmations.length, 0);
    assert.equal((await get('nutrition/entries/')).length, 0);
    stage = 'Confirmation et totaux';
    await click('Ajouter au journal');
    await click('Confirmer');
    await wait('Connexion indisponible. Vérifie le réseau puis réessaie.');
    assert.equal((await get('nutrition/entries/')).length, 2);
    await click('Ajouter au journal');
    await click('Confirmer');
    await wait('Analyse ajoutée au journal.');
    assert.equal(confirmations.length, 2);
    assert.deepEqual(confirmations[0], confirmations[1]);
    assert.equal(confirmations[0].confirm, true);
    const entries = await get('nutrition/entries/');
    assert.equal(entries.length, 2);
    const apple = entries.find((item) => item.food_name_fr === 'Pomme cuite');
    assert.equal(Number(apple.quantity_grams), 130.5);
    assert.equal(Number(apple.calories), 80.91);
    assert.ok(apple.source_reference.startsWith('ai:'));
    assert.ok(entries.some((item) => item.source_reference.startsWith('USDA')));
    stage = 'Historique Vision';
    await click('Nouvelle photo');
    await click('Historique');
    await page.getByText('Pomme cuite · Banane crue', { exact: true }).last().click();
    await wait('Analyse ajoutée au journal.');
    assert.ok(!(await control('Ajouter au journal').isVisible()));
    assert.deepEqual(errors, []);
    console.log(
      'Vision OK · sélecteur caméra Web et galerie, JPEG, consentement, correction, USDA, confirmation et historique',
    );
  }
} catch (error) {
  // Playwright call logs may include authentication headers. Never print the error object.
  console.error('Échec QA IA ·', stage, '·', error.name);
  if (history && page) console.error('Visible QA fixtures', await page.getByText(/^QA[0-9]+ /).allTextContents().then(rows => rows.map(row => row.split(' ')[0])));
  process.exitCode = 1;
} finally {
  resumeAnswer.resolve();
  await page?.unrouteAll({ behavior: 'wait' });
  await context?.close();
  await browser?.close();
  server.stdin.end();
  if ((await exit)[0] !== 0) process.exitCode = 1;
}
