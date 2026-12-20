import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const api = process.env.EXPO_PUBLIC_API_URL?.trim() || '';
if (!api) {
  console.warn('::warning::EXPO_PUBLIC_API_URL is unset. Only the public screens will be available.');
} else {
  const url = URL.canParse(api) && new URL(api);
  if (
    !url ||
    !/^https:\/\/[a-z0-9.-]+(:\d+)?\/[a-z0-9._~/-]*$/i.test(api) ||
    !url.hostname.includes('.') ||
    url.hostname.endsWith('.localhost') ||
    /^\d+\.\d+\.\d+\.\d+$/.test(url.hostname) ||
    !/\/api\/?$/.test(url.pathname)
  ) {
    throw new Error(
      'EXPO_PUBLIC_API_URL must be a public HTTPS API URL ending in /api/ without credentials.',
    );
  }
}

// The Pages artifact must never pick up a developer's local .env files.
const require = createRequire(import.meta.url);
execFileSync(process.execPath, [require.resolve('expo/bin/cli'), 'export', '--platform', 'web'], {
  stdio: 'inherit',
  env: { ...process.env, FITLIFE_PAGES: '1', EXPO_NO_DOTENV: '1', EXPO_PUBLIC_API_URL: api },
});

// GitHub Pages serves this document at the requested URL with HTTP 404.
copyFileSync('dist/+not-found.html', 'dist/404.html');
const base = '/fitlife-fitness-nutrition/';
for (const file of readdirSync('dist', { recursive: true })) {
  if (!file.endsWith('.html')) continue;
  const html = readFileSync(join('dist', file), 'utf8');
  if (!html.includes(`src="${base}_expo/`)) throw new Error(`Missing Expo bundle for ${file}`);
  for (const [, path] of html.matchAll(/(?:href|src)="(\/[^"]+)"/g)) {
    if (!path.startsWith(base) || !existsSync(join('dist', path.slice(base.length)))) {
      throw new Error(`Invalid Pages asset in ${file}: ${path}`);
    }
  }
}
