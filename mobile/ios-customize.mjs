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
// Google's public TEST AdMob app id; the real one comes from the GitHub repository variable ADMOB_APP_ID
export const ADMOB_TEST_APP = 'ca-app-pub-3940256099942544~1458002511';
export const ADMOB_APP_RE = /^ca-app-pub-\d{16}~\d{10}$/;
// Google sign-in: the iOS OAuth client of the "Sandal Royale" Google Cloud project. Google's sheet returns to the app
// through the reversed client id, so it must be a URL scheme of the app (Google's SDK stops the app if it is missing).
export const GOOGLE_IOS_CLIENT = '1022660900579-m8lveolehjlvvptp7i6qglou6m4tgml4.apps.googleusercontent.com';
export const googleScheme = (id) => id.split('.').reverse().join('.');
export function patchPlist(xml, { displayName = 'حرب النعال', admobAppId = ADMOB_TEST_APP } = {}) {
  if (!ADMOB_APP_RE.test(admobAppId)) throw new Error('ADMOB_APP_ID must look like ca-app-pub-0000000000000000~0000000000');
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
  // Google AdMob (rewarded ads): app id, Google's ad-network id for Apple's install attribution, and the text of Apple's tracking question
  x = setKey(x, 'GADApplicationIdentifier', `<string>${admobAppId}</string>`);
  x = setKey(x, 'SKAdNetworkItems', '<array>\n\t\t<dict>\n\t\t\t<key>SKAdNetworkIdentifier</key>\n\t\t\t<string>cstr6suwn9.skadnetwork</string>\n\t\t</dict>\n\t</array>');
  x = setKey(x, 'NSUserTrackingUsageDescription', '<string>نستخدمه عشان نعرض لك إعلانات تناسبك، والإعلانات تدعم اللعبة وتعطيك عملات مجانية.</string>');
  x = setKey(x, 'GIDClientID', `<string>${GOOGLE_IOS_CLIENT}</string>`);
  // (nested arrays: drop an older copy whole first, the simple key matcher would stop at the inner </array>)
  x = x.replace(/\s*<key>CFBundleURLTypes<\/key>\s*<array>\s*(?:<dict>[\s\S]*?<\/dict>\s*)*<\/array>/, '');
  x = setKey(x, 'CFBundleURLTypes',`<array>\n\t\t<dict>\n\t\t\t<key>CFBundleURLName</key>\n\t\t\t<string>google-sign-in</string>\n\t\t\t<key>CFBundleURLSchemes</key>\n\t\t\t<array>\n\t\t\t\t<string>${googleScheme(GOOGLE_IOS_CLIENT)}</string>\n\t\t\t</array>\n\t\t</dict>\n\t</array>`);
  return x;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const f = process.argv[2];
  if (!f) { console.error('::error::usage: node ios-customize.mjs <Info.plist>'); process.exit(1); }
  const admobAppId = String(process.env.ADMOB_APP_ID || '').trim() || ADMOB_TEST_APP;
  if (admobAppId === ADMOB_TEST_APP) console.log('::warning::ADMOB_APP_ID is not set: the app uses Google’s TEST AdMob app id (test ads only, no money)');
  writeFileSync(f, patchPlist(readFileSync(f, 'utf8'), { admobAppId }));
  console.log('Info.plist patched: landscape only, display name set, status bar hidden, no ATS exceptions, AdMob ' + admobAppId);
}
