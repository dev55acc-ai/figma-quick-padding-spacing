import { readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const HTML = readFileSync(join(ROOT, 'index.html'), 'utf8');
const failures = [];

const forbidden = [
  ['G-XXXXXXXXXX', 'placeholder Google Analytics id'],
  ['github.com/dev55acc-ai', 'dead GitHub link (404)'],
  ['Auto-Layout Resizer', 'invented product that does not exist'],
  ['Component Factory', 'invented product that does not exist'],
  ['Design System Inspector', 'invented product that does not exist'],
  ['Coming soon', 'placeholder product card'],
  ['lorem ipsum', 'placeholder copy']
];

for (const [needle, why] of forbidden) {
  if (HTML.toLowerCase().includes(needle.toLowerCase())) {
    failures.push(`index.html contains ${why}: "${needle}"`);
  }
}

if (/<script[^>]+src=["']https:\/\/www\.googletagmanager\.com/.test(HTML)) {
  failures.push('index.html loads an external analytics script unconditionally');
}
if (HTML.includes('googletagmanager.com')) {
  const guarded = /if\s*\(!id\s*\|\|/.test(HTML);
  const nullDefault = /ga4_measurement_id:\s*null/.test(HTML);
  if (!guarded || !nullDefault) {
    failures.push('analytics loader must be guarded with a null default measurement id');
  }
}

const hrefs = [...HTML.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
for (const href of hrefs) {
  if (href.startsWith('#') || href.startsWith('http://') || href.startsWith('https://') || href.startsWith('mailto:')) {
    continue;
  }
  if (href.startsWith('data:')) continue;
  const clean = href.split('?')[0];
  let target = clean === '/' ? join(ROOT, 'index.html') : join(ROOT, clean.replace(/^\//, ''));
  if (existsSync(target) && statSync(target).isDirectory()) {
    target = join(target, 'index.html');
  }
  if (!existsSync(target) || !statSync(target).isFile()) {
    failures.push(`internal link points at a missing file: ${href}`);
  }
}

const zipPath = join(ROOT, 'download', 'quick-padding-spacing-v1.0.0.zip');
if (!existsSync(zipPath)) {
  failures.push('download zip is missing');
}

const manifest = JSON.parse(readFileSync(join(ROOT, 'quick-padding-spacing', 'manifest.json'), 'utf8'));
if (manifest.version !== '1.0.0') {
  failures.push(`manifest version is ${manifest.version}, expected 1.0.0`);
}
if (!zipPath.includes('v' + manifest.version)) {
  failures.push('download zip name does not match manifest version');
}

const report = {
  checked_at: new Date().toISOString(),
  links_checked: hrefs.length,
  forbidden_claims: forbidden.length,
  manifest_version: manifest.version,
  download_zip: existsSync(zipPath),
  failures
};

console.log(JSON.stringify(report, null, 2));
if (failures.length > 0) {
  process.exit(1);
}
