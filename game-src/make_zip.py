"""Puts a freshly built dist/index.html into ../game.zip (keeps the art and the character model already inside it).
Usage:  ./build.sh && python3 make_zip.py"""
import os, zipfile
here = os.path.dirname(os.path.abspath(__file__)); zpath = os.path.join(here, '..', 'game.zip')
old = zipfile.ZipFile(zpath); files = {n: old.read(n) for n in old.namelist()}; old.close()
files['index.html'] = open(os.path.join(here, 'dist', 'index.html'), 'rb').read()
with zipfile.ZipFile(zpath, 'w', zipfile.ZIP_DEFLATED) as z:
    for n in sorted(files):
        zi = zipfile.ZipInfo(n, date_time=(2026, 1, 1, 0, 0, 0)); zi.compress_type = zipfile.ZIP_DEFLATED; z.writestr(zi, files[n])
print('game.zip updated:', len(files), 'files')
