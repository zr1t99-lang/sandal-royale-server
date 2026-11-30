#!/bin/bash
# Builds the single-page game (index.html) from the source parts, in load order.
cd "$(dirname "$0")"
mkdir -p dist
cat src/00_head.html src/0[1-9]_*.js src/99_tail.html > dist/index.html
cat src/0[1-9]_*.js > dist/_body_check.js && node --check dist/_body_check.js && rm dist/_body_check.js
echo "built dist/index.html"
