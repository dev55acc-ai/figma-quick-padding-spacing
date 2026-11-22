import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PLUGIN = join(ROOT, 'quick-padding-spacing');
const failures = [];

function fail(message) {
  failures.push(message);
}

const manifestPath = join(PLUGIN, 'manifest.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));

const required = ['name', 'id', 'version', 'api', 'main', 'ui', 'editorType'];
for (const key of required) {
  if (!manifest[key]) fail(`manifest missing required field: ${key}`);
}

for (const field of ['main', 'ui', 'icon']) {
  if (manifest[field] && !existsSync(join(PLUGIN, manifest[field]))) {
    fail(`manifest ${field} points at a missing file: ${manifest[field]}`);
  }
}

if (manifest.version !== '1.0.0') fail(`manifest version is ${manifest.version}, expected 1.0.0`);

const allowed = manifest.networkAccess && manifest.networkAccess.allowedDomains;
if (!Array.isArray(allowed) || allowed.length !== 1 || allowed[0] !== 'none') {
  fail('networkAccess.allowedDomains must be exactly ["none"]');
}

const mainSrc = readFileSync(join(PLUGIN, 'main.js'), 'utf8');
if (/\bfetch\s*\(/.test(mainSrc) || /XMLHttpRequest/.test(mainSrc)) {
  fail('main.js performs network requests but manifest allows none');
}

const uiSrc = readFileSync(join(PLUGIN, 'index.html'), 'utf8');
for (const type of ['apply', 'ready', 'close']) {
  if (!uiSrc.includes(`type: '${type}'`)) fail(`UI never posts message type "${type}"`);
}
if (!mainSrc.includes("msg.type === 'apply'")) fail('main.js does not handle apply messages');
if (!mainSrc.includes("msg.type === 'ready'")) fail('main.js does not answer ready messages');

const zip = join(ROOT, 'download', 'quick-padding-spacing-v1.0.0.zip');
if (!existsSync(zip)) fail('download bundle is missing');

const report = {
  checked_at: new Date().toISOString(),
  plugin: manifest.name,
  version: manifest.version,
  network: allowed,
  bundle: existsSync(zip),
  failures
};

console.log(JSON.stringify(report, null, 2));
if (failures.length > 0) process.exit(1);
