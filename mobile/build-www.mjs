// Makes mobile/www (the game inside the iPhone app) from ../game.zip — the SAME files the server serves.
// Also writes the 4 character text parts the game loads (the server makes them on the fly from the .glb).
// No dependencies:  node build-www.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

export function unzip(file, out) {
  const b = readFileSync(file); let e = b.length - 22; while (e > 0 && b.readUInt32LE(e) !== 0x06054b50) e--;
  const n = b.readUInt16LE(e + 10); let p = b.readUInt32LE(e + 16); const names = [];
  for (let i = 0; i < n; i++) {
    const method = b.readUInt16LE(p + 10), csize = b.readUInt32LE(p + 20), nl = b.readUInt16LE(p + 28), el = b.readUInt16LE(p + 30), cl = b.readUInt16LE(p + 32), off = b.readUInt32LE(p + 42);
    const name = b.toString('utf8', p + 46, p + 46 + nl); p += 46 + nl + el + cl;
    if (name.endsWith('/')) continue;
    const dest = resolve(out, name); if (!dest.startsWith(resolve(out))) throw new Error('bad path in zip: ' + name);
    const lh = off + 30 + b.readUInt16LE(off + 26) + b.readUInt16LE(off + 28), raw = b.subarray(lh, lh + csize);
    mkdirSync(dirname(dest), { recursive: true }); writeFileSync(dest, method === 0 ? raw : inflateRawSync(raw)); names.push(name);
  }
  return names;
}
// same split as server.js getParts(): base64 of the .glb in 4 parts, each a multiple of 4 characters
export function glbParts(buf, n = 4) {
  const s = buf.toString('base64'); let q = Math.ceil(s.length / n); q += (4 - q % 4) % 4;
  return Array.from({ length: n }, (_, i) => s.slice(i * q, (i + 1) * q));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = dirname(fileURLToPath(import.meta.url)), www = join(dir, 'www');
  rmSync(www, { recursive: true, force: true }); mkdirSync(www);
  const names = unzip(join(dir, '..', 'game.zip'), www);
  const glb = join(www, 'assets', 'sandal_character_v2.glb');
  if (!existsSync(glb)) { console.error('::error::game.zip has no assets/sandal_character_v2.glb'); process.exit(1); }
  glbParts(readFileSync(glb)).forEach((t, i) => writeFileSync(join(www, 'assets', 'sandal_character.b64.' + i + '.txt'), t));
  rmSync(glb);   // the app only needs the text parts
  const html = readFileSync(join(www, 'index.html'), 'utf8');
  const ext = [...html.matchAll(/<(?:script|link)[^>]+(?:src|href)="(https?:[^"]+)"/g)].map(m => m[1]);
  if (ext.length) { console.error('::error::index.html still loads files from the internet: ' + ext.join(', ')); process.exit(1); }
  console.log('www ready: ' + names.length + ' files from game.zip + 4 character parts');
}
