// Linux checks for the iPhone shell (no Mac, no network):  node mobile/test-mobile.mjs
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { patchPlist } from './ios-customize.mjs';
import { buildConfig } from './configure.mjs';
import { unzip, MODELS } from './build-www.mjs';

const dir = dirname(fileURLToPath(import.meta.url));
let n = 0; const ok = (m) => { n++; console.log('  ✓ ' + m); };

const p = patchPlist(readFileSync(join(dir, 'resources/Info.plist.sample'), 'utf8'));
assert.match(p, /<key>CFBundleDisplayName<\/key>\s*<string>حرب النعال<\/string>/); ok('display name حرب النعال');
const orient = /<key>UISupportedInterfaceOrientations<\/key>\s*<array>([\s\S]*?)<\/array>/.exec(p)[1];
assert.match(orient, /LandscapeLeft/); assert.match(orient, /LandscapeRight/); assert.doesNotMatch(orient, /Portrait/); ok('landscape only');
assert.match(p, /<key>UIStatusBarHidden<\/key>\s*<true\/>/); ok('status bar hidden');
assert.doesNotMatch(p, /NSAppTransportSecurity|NSAllowsArbitraryLoads/); ok('no insecure network exceptions');
assert.match(p, /<key>ITSAppUsesNonExemptEncryption<\/key>\s*<false\/>/); ok('export compliance flag');
assert.match(p, /<key>GADApplicationIdentifier<\/key>\s*<string>ca-app-pub-3940256099942544~1458002511<\/string>/); ok('AdMob test app id by default');
assert.match(p, /cstr6suwn9\.skadnetwork/); assert.match(p, /<key>NSUserTrackingUsageDescription<\/key>\s*<string>[^<]+<\/string>/); ok('AdMob network id + tracking question text');
assert.match(patchPlist(readFileSync(join(dir, 'resources/Info.plist.sample'), 'utf8'), { admobAppId: 'ca-app-pub-1234567890123456~1234567890' }), /ca-app-pub-1234567890123456~1234567890/); ok('real AdMob app id goes in');
assert.throws(() => patchPlist(p, { admobAppId: 'ca-app-pub-123/456' })); ok('an ad UNIT id (with /) is refused as app id');
assert.equal(patchPlist(p), p); ok('patch is repeatable');
assert.match(p, /<key>CFBundleURLSchemes<\/key>\s*<array>\s*<string>com\.googleusercontent\.apps\.1022660900579-m8lveolehjlvvptp7i6qglou6m4tgml4<\/string>/); assert.match(p, /<key>GIDClientID<\/key>/); ok('Google sign-in: client id + reversed URL scheme');

const tpl = JSON.parse(readFileSync(join(dir, 'capacitor.config.template.json'), 'utf8'));
assert.ok(buildConfig({}, tpl).errors.length); assert.ok(buildConfig({ BUNDLE_ID: 'com.example.x' }, tpl).errors.length);
const c = buildConfig({ BUNDLE_ID: 'com.doonstudios.sandalroyale' }, tpl).cfg;
assert.equal(c.appId, 'com.doonstudios.sandalroyale'); assert.equal(c.webDir, 'www'); assert.equal(c.server, undefined); ok('config: bundled game, no remote server.url');
assert.deepEqual(c.plugins.SocialLogin.providers, { google: true, facebook: false, apple: false, twitter: false }); ok('social login bundles Google only (no Facebook SDK)');

const t = mkdtempSync(join(tmpdir(), 'srw-'));
try {
  const names = unzip(join(dir, '..', 'game.zip'), t);
  for (const f of ['index.html', 'privacy.html', 'support.html', 'vendor/three.min.js', 'vendor/fonts.css', 'art/L/room.jpg', 'art/L/mode_classic.jpg', 'ui/shop/hat_crown.webp', ...MODELS]) assert.ok(names.includes(f), f);
  ok('game.zip has the game, libraries, fonts, privacy + support pages');
  const html = readFileSync(join(t, 'index.html'), 'utf8');
  assert.deepEqual([...html.matchAll(/<(?:script|link)[^>]+(?:src|href)="(https?:[^"]+)"/g)].map(m => m[1]), []); ok('index.html loads nothing from the internet');
  const css = readFileSync(join(t, 'vendor/fonts.css'), 'utf8');
  for (const m of css.matchAll(/url\(([^)]+)\)/g)) assert.ok(existsSync(join(t, 'vendor', m[1])), m[1]);
  ok('every font file in fonts.css exists (' + readdirSync(join(t, 'vendor/fonts')).filter(f => f.endsWith('.woff2')).length + ')');
  for (const f of MODELS) { const b = readFileSync(join(t, f)); assert.equal(b.toString('latin1', 0, 4), 'glTF'); assert.equal(b.readUInt32LE(8), b.length); } ok('every character and prop model is a complete .glb');
  assert.match(html, /wss:\/\/sandal-royale-eu\.onrender\.com/); ok('online play points at the Frankfurt server');
  const pkgj = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  assert.ok(pkgj.dependencies['@capgo/native-purchases']); assert.match(html, /window.SR_PAY = {/);
  for (const id of ['sr.coins.500','sr.coins.1100','sr.coins.3000','sr.coins.6500','sr.coins.14000','sr.gems.20','sr.gems.44','sr.gems.120','sr.gems.270','sr.gems.600']) { const a = id.split('.')[2]; assert.match(html, new RegExp('n: ' + a + '[,} ]')); }
  ok('StoreKit purchases are wired (plugin + SR_PAY + 10 pack ids)');
} finally { rmSync(t, { recursive: true, force: true }); }
console.log(`\n${n} checks passed`);
