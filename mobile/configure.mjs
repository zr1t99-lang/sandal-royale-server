// Writes mobile/capacitor.config.json from the template + BUNDLE_ID (GitHub repository variable, passed in by the workflow).
// The game is bundled inside the app (webDir www), so no server address is needed here: online play uses the address in the game code.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export const BUNDLE_RE = /^[A-Za-z][A-Za-z0-9-]*(\.[A-Za-z0-9-]+){2,}$/;
export function buildConfig(env, template) {
  const id = String(env.BUNDLE_ID || '').trim();
  const errors = [];
  if (!id) errors.push('BUNDLE_ID is missing (set the GitHub repository variable BUNDLE_ID, e.g. com.doonstudios.sandalroyale).');
  else if (!BUNDLE_RE.test(id) || /^com\.example\./i.test(id)) errors.push('BUNDLE_ID is invalid or still the example value.');
  if (errors.length) return { errors };
  const cfg = JSON.parse(JSON.stringify(template));
  cfg.appId = id;
  return { cfg, errors };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = dirname(fileURLToPath(import.meta.url));
  const { cfg, errors } = buildConfig(process.env, JSON.parse(readFileSync(join(dir, 'capacitor.config.template.json'), 'utf8')));
  if (errors.length) { for (const e of errors) console.error('::error::' + e); process.exit(1); }
  writeFileSync(join(dir, 'capacitor.config.json'), JSON.stringify(cfg, null, 2) + '\n');
  console.log('capacitor.config.json written for ' + cfg.appId);
}
