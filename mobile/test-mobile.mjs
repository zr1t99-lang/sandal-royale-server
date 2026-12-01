// Linux checks for the iPhone shell (no Mac, no network):  node mobile/test-mobile.mjs
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { patchPlist } from './ios-customize.mjs';
import { buildConfig } from './configure.mjs';
import { unzip, glbParts } from './build-www.mjs';

const dir = dirname(fileURLToPath(import.meta.url));
let n = 0; const ok = (m) => { n++; console.log('  ✓ ' + m); };

const p = patchPlist(readFileSync(join(dir, 'resources/Info.plist.sample'), 'utf8'));
assert.match(p, /<key>CFBundleDisplayName<\/key>\s*<string>حرب النعال<\/string>/); ok('display name حرب النعال');
const orient = /<key>UISupportedInterfaceOrientations<\/key>\s*<array>([\s\S]*?)<\/array>/.exec(p)[1];
assert.match(orient, /LandscapeLeft/); assert.match(orient, /LandscapeRight/); assert.doesNotMatch(orient, /Portrait/); ok('landscape only');
assert.match(p, /<key>UIStatusBarHidden<\/key>\s*<true\/>/); ok('status bar hidden');
assert.doesNotMatch(p, /NSAppTransportSecurity|NSAllowsArbitraryLoads/); ok('no insecure network exceptions');
assert.match(p, /<key>ITSAppUsesNonExemptEncryption<\/key>\s*<false\/>/); ok('export compliance flag');
assert.equal(patchPlist(p), p); ok('patch is repeatable');

const tpl = JSON.parse(readFileSync(join(dir, 'capacitor.config.template.json'), 'utf8'));
assert.ok(buildConfig({}, tpl).errors.length); assert.ok(buildConfig({ BUNDLE_ID: 'com.example.x' }, tpl).errors.length);
const c = buildConfig({ BUNDLE_ID: 'com.doonstudios.sandalroyale' }, tpl).cfg;
assert.equal(c.appId, 'com.doonstudios.sandalroyale'); assert.equal(c.webDir, 'www'); assert.equal(c.server, undefined); ok('config: bundled game, no remote server.url');

const t = mkdtempSync(join(tmpdir(), 'srw-'));
try {
  const names = unzip(join(dir, '..', 'game.zip'), t);
  for (const f of ['index.html', 'privacy.html', 'support.html', 'vendor/three.min.js', 'vendor/fonts.css', 'assets/sandal_character_v2.glb']) assert.ok(names.includes(f), f);
  ok('game.zip has the game, libraries, fonts, privacy + support pages');
  const html = readFileSync(join(t, 'index.html'), 'utf8');
  assert.deepEqual([...html.matchAll(/<(?:script|link)[^>]+(?:src|href)="(https?:[^"]+)"/g)].map(m => m[1]), []); ok('index.html loads nothing from the internet');
  const css = readFileSync(join(t, 'vendor/fonts.css'), 'utf8');
  for (const m of css.matchAll(/url\(([^)]+)\)/g)) assert.ok(existsSync(join(t, 'vendor', m[1])), m[1]);
  ok('every font file in fonts.css exists (' + readdirSync(join(t, 'vendor/fonts')).filter(f => f.endsWith('.woff2')).length + ')');
  const glb = readFileSync(join(t, 'assets/sandal_character_v2.glb')), parts = glbParts(glb);
  assert.equal(parts.length, 4); assert.ok(parts.every(s => s.length % 4 === 0 || s === parts[3]));
  assert.ok(Buffer.from(parts.join(''), 'base64').equals(glb)); ok('character parts rebuild the exact .glb');
  assert.match(html, /wss:\/\/sandal-royale-eu\.onrender\.com/); ok('online play points at the Frankfurt server');
} finally { rmSync(t, { recursive: true, force: true }); }
console.log(`\n${n} checks passed`);
