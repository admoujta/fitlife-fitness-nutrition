// Expo Web export + actual Vercel Preview API. Only static files come from disk.
// Use a disposable pilot account and a public food photo. No production fallback.
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const [, , directory, configPath, photo] = process.argv;
assert.ok(directory && configPath && photo);
assert.equal(statSync(configPath).mode & 0o077, 0);
const { origin, username, password, preview_access } = JSON.parse(readFileSync(configPath, 'utf8'));
assert.match(origin, /^https:\/\/fitlife-v4-agent-[a-z0-9-]+\.vercel\.app$/);
assert.ok(preview_access && username && password);
const root = resolve(directory);
const browser = await chromium.launch({ channel: 'chrome' });
let step = 'login';
try {
  const page = await browser.newPage({
    viewport: { width: 393, height: 852 }, reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  page.setDefaultTimeout(30000);
  const submissions = [];
  const states = new Set();
  const failures = [];
  page.on('pageerror', () => failures.push('page'));
  await page.route('**/*', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== origin) {
      failures.push('unexpected origin');
      return route.abort();
    }
    if (!url.pathname.startsWith('/api/')) {
      const file = resolve(root, url.pathname === '/' ? 'index.html' : '.' + url.pathname);
      assert.ok(file.startsWith(root + sep));
      return route.fulfill({ path: file });
    }
    if (req.method() === 'POST' && /\/(messages|vision)\/$/.test(url.pathname)) {
      const body = req.postDataJSON();
      assert.ok(body.consent && body.private_mac && !body.google_paid && !body.local_inference);
      submissions.push(body.request_id);
    }
    return route.continue({ headers: { ...req.headers(), 'x-vercel-protection-bypass': preview_access } });
  });
  page.on('response', (res) => {
    const path = new URL(res.url()).pathname;
    if (res.status() >= 400) failures.push([path.replace(/[\da-f-]{36}/g, 'id'), res.status()]);
  });
  const control = (name, role = 'button') => page.getByRole(role, { name, exact: true }).last();
  const click = (name, role) => control(name, role).click();
  const field = (name) => page.getByLabel(name, { exact: true });
  const wait = (text) => page.getByText(text, { exact: true }).last().waitFor({ state: 'visible' });
  async function send(button) {
    const consent = page.getByRole('checkbox', { name: /Mac privé/ }).last();
    assert.ok(await control(button).isDisabled());
    await consent.click();
    const accepted = page.waitForResponse((res) => res.status() === 202 && res.request().method() === 'POST');
    const start = Date.now();
    await click(button);
    const receipt = await (await accepted).json();
    assert.equal(receipt.request_id, submissions.at(-1));
    states.add(receipt.state);
    while (true) {
      const res = await page.waitForResponse((x) => x.url().endsWith('/jobs/' + receipt.request_id + '/'));
      const body = await res.json();
      if (res.status() === 202) {
        states.add(body.state);
        continue;
      }
      assert.equal(res.status(), 200);
      assert.ok(!body.error, 'terminal error ' + body.error);
      console.log(step, Date.now() - start, 'ms');
      return body;
    }
  }
  await page.goto(origin);
  await click('Se connecter');
  await field('Nom d’utilisateur').last().fill(username);
  await field('Mot de passe').last().fill(password);
  await click('Se connecter');
  await wait('Performance');
  await click('Coach', 'tab');
  step = 'coach';
  await wait(/demandes restantes/);
  await field('Message').fill('Comment rester régulier quand je fais du sport à la maison ?');
  const first = await send('Envoyer');
  assert.ok(first.at(-1).recipient === 'private_mac' && first.at(-1).content.length);
  await wait(first.at(-1).content);
  step = 'history';
  await field('Message').fill('Et si je manque de temps ?');
  const second = await send('Envoyer');
  assert.equal(second.length, 4);
  assert.equal(second[1].id, first[1].id);
  await wait(second.at(-1).content);
  step = 'program';
  await click('Nouvelle conversation');
  await click('Construire mon programme');
  await click('2');
  await click('Préparer la question');
  const answer = (await send('Envoyer')).at(-1);
  assert.equal(answer.sessions.length, 2);
  await click('Planifier ces séances');
  await click('Confirmer et enregistrer');
  await wait('Programme planifié');
  step = 'vision';
  await click('Nutrition', 'tab');
  await click('Analyser une photo');
  const chosen = page.waitForEvent('filechooser');
  await click('Choisir dans la galerie');
  await (await chosen).setFiles(photo);
  await wait('Retirer la photo');
  const analysis = await send('Analyser');
  assert.ok(analysis.items.length && !analysis.confirmed_at);
  await wait(/Estimation IA/);
  await field('Portion (g)').first().fill('123');
  await click('Ajouter au journal');
  await click('Confirmer');
  await wait('Analyse ajoutée au journal.');
  assert.equal(new Set(submissions).size, 4);
  assert.equal(submissions.length, 4);
  assert.ok(states.has('queued') && states.has('running'));
  assert.deepEqual(failures, []);
  console.log('OK', analysis.items.length, 'items, 2 sessions, 4 jobs, consent and confirmation');
} catch (error) {
  console.error('Failed during', step, error.name, error.message.split('\n')[0].slice(0, 120));
  process.exitCode = 1;
} finally {
  await browser.close();
}
