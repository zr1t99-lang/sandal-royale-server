"""Puts a freshly built dist/index.html, the local libraries/fonts (vendor/) and the privacy/support pages (pages/)
into ../game.zip (keeps the art and the character model already inside it).
Usage:  ./build.sh && python3 make_zip.py"""
import os, zipfile
here = os.path.dirname(os.path.abspath(__file__)); zpath = os.path.join(here, '..', 'game.zip')
old = zipfile.ZipFile(zpath); files = {n: old.read(n) for n in old.namelist()}; old.close()
files['index.html'] = open(os.path.join(here, 'dist', 'index.html'), 'rb').read()
for sub, prefix in (('vendor', 'vendor/'), ('pages', ''), ('ui', 'ui/'), ('assets', 'assets/'), ('art/L', 'art/L/')):
    base = os.path.join(here, sub)
    for root, _, names in os.walk(base):
        for f in names:
            full = os.path.join(root, f); files[prefix + os.path.relpath(full, base).replace(os.sep, '/')] = open(full, 'rb').read()
files.pop('assets/sandal_character_v2.glb', None)      # replaced by assets/char_*_v1.glb
with zipfile.ZipFile(zpath, 'w', zipfile.ZIP_DEFLATED) as z:
    for n in sorted(files):
        zi = zipfile.ZipInfo(n, date_time=(2026, 1, 1, 0, 0, 0)); zi.compress_type = zipfile.ZIP_DEFLATED; z.writestr(zi, files[n])
print('game.zip updated:', len(files), 'files')
