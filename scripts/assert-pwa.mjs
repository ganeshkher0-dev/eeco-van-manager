// Build-time assertion for task 1.3 / requirement 8.1: after `npm run build`
// the dist output must contain manifest.webmanifest and the emitted service
// worker file, the manifest must describe the installable app (name,
// standalone display, hash dashboard start_url, maskable 192/512 icons), and
// the service worker must contain the precache manifest wiring.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

const failures = [];
const check = (condition, message) => {
  if (!condition) failures.push(message);
};

const manifestPath = join(dist, 'manifest.webmanifest');
check(existsSync(manifestPath), 'dist/manifest.webmanifest was not emitted');

let manifest = null;
if (existsSync(manifestPath)) {
  try {
    manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  } catch (err) {
    failures.push(`manifest.webmanifest is not valid JSON: ${err.message}`);
  }
}

if (manifest) {
  check(manifest.name === 'Eeco Van Manager', `manifest name should be "Eeco Van Manager", got ${manifest.name}`);
  check(manifest.short_name === 'Eeco Manager', `manifest short_name should be "Eeco Manager", got ${manifest.short_name}`);
  check(manifest.display === 'standalone', `manifest display should be "standalone", got ${manifest.display}`);
  check(
    typeof manifest.start_url === 'string' && manifest.start_url.includes('#/dashboard'),
    `manifest start_url should point at the hash dashboard route, got ${manifest.start_url}`,
  );
  check(typeof manifest.theme_color === 'string', 'manifest theme_color is missing');
  check(typeof manifest.background_color === 'string', 'manifest background_color is missing');
  const icons = Array.isArray(manifest.icons) ? manifest.icons : [];
  const maskableSizes = icons
    .filter((i) => (i.purpose || '').includes('maskable'))
    .map((i) => i.sizes);
  check(maskableSizes.includes('192x192'), 'manifest is missing a maskable 192x192 icon');
  check(maskableSizes.includes('512x512'), 'manifest is missing a maskable 512x512 icon');
  for (const icon of icons) {
    const iconFile = join(dist, icon.src.replace(/^\//, ''));
    check(existsSync(iconFile), `manifest icon file dist/${icon.src.replace(/^\//, '')} was not emitted`);
  }
}

const swPath = join(dist, 'sw.js');
check(existsSync(swPath), 'dist/sw.js (service worker) was not emitted');
if (existsSync(swPath)) {
  const sw = readFileSync(swPath, 'utf8');
  check(
    sw.includes('precacheAndRoute') || sw.includes('precache'),
    'service worker does not contain precache wiring',
  );
}

const indexPath = join(dist, 'index.html');
if (existsSync(indexPath)) {
  const html = readFileSync(indexPath, 'utf8');
  check(html.includes('manifest.webmanifest'), 'dist/index.html does not link manifest.webmanifest');
} else {
  failures.push('dist/index.html was not emitted');
}

if (failures.length > 0) {
  console.error('PWA build assertion failed:');
  for (const f of failures) console.error(` - ${f}`);
  process.exit(1);
}

console.log('PWA build assertion passed: manifest.webmanifest and sw.js emitted with expected manifest fields.');
