#!/bin/sh
# Sube la versión del service worker (ejecutar antes de CADA publicación): ui/sw.js const V
cd "$(dirname "$0")/.." && sed -i "s/^const V='sp-[^']*'/const V='sp-$(date +%Y%m%d%H%M%S)'/" ui/sw.js && grep -m1 "^const V" ui/sw.js
