// Patches the Info.plist that `npx cap add ios` creates: landscape only, name «حرب النعال», full screen without the status bar,
// no insecure-network exceptions. Pure text edits, tested on Linux by test-mobile.mjs.   node ios-customize.mjs <Info.plist>
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const VALUE = '(?:<string>[\\s\\S]*?</string>|<array>[\\s\\S]*?</array>|<dict>[\\s\\S]*?</dict>|<true\\s*/>|<false\\s*/>|<integer>[\\s\\S]*?</integer>)';
const arr = (items) => `<array>\n${items.map((x) => `\t\t<string>${x}</string>`).join('\n')}\n\t</array>`;
export function setKey(xml, key, valueXml) {
  const re = new RegExp(`<key>${key.replace(/[~.]/g, '\\$&')}</key>\\s*${VALUE}`);
  const piece = `<key>${key}</key>\n\t${valueXml}`;
  if (re.test(xml)) return xml.replace(re, () => piece);
  const at = xml.lastIndexOf('</dict>');
  if (at < 0) throw new Error('not an Info.plist (no closing </dict>)');
  return xml.slice(0, at) + `\t${piece}\n` + xml.slice(at);
}
export function removeKey(xml, key) { return xml.replace(new RegExp(`\\s*<key>${key}</key>\\s*${VALUE}`), ''); }
export function patchPlist(xml, { displayName = 'حرب النعال' } = {}) {
  let x = xml;
  const land = arr(['UIInterfaceOrientationLandscapeRight', 'UIInterfaceOrientationLandscapeLeft']);
  x = setKey(x, 'CFBundleDisplayName', `<string>${displayName}</string>`);
  x = setKey(x, 'UISupportedInterfaceOrientations', land);
  x = setKey(x, 'UISupportedInterfaceOrientations~ipad', land);
  x = setKey(x, 'UIRequiresFullScreen', '<true/>');
  x = setKey(x, 'UIStatusBarHidden', '<true/>');
  x = setKey(x, 'UIViewControllerBasedStatusBarAppearance', '<false/>');
  x = setKey(x, 'ITSAppUsesNonExemptEncryption', '<false/>');   // only the standard HTTPS/WSS built into iOS
  x = removeKey(x, 'NSAppTransportSecurity');                    // every connection must be secure
  return x;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const f = process.argv[2];
  if (!f) { console.error('::error::usage: node ios-customize.mjs <Info.plist>'); process.exit(1); }
  writeFileSync(f, patchPlist(readFileSync(f, 'utf8')));
  console.log('Info.plist patched: landscape only, display name set, status bar hidden, no ATS exceptions');
}
