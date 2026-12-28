#!/usr/bin/env bash
# Arma terminal/terminal3d.js (el interior de la terminal en 3D) desde src/terminal/3d/.  Uso: bash tools/terminal3d.sh   (necesita node y red para npm)
set -e
R="$(cd "$(dirname "$0")/.." && pwd)"
T="${TMPDIR:-/tmp}/sg3d-armado"
mkdir -p "$T"
[ -d "$T/node_modules/three" ] || npm install --prefix "$T" --no-save three@0.188.0 esbuild@0.28.2 >/dev/null
NODE_PATH="$T/node_modules" "$T/node_modules/.bin/esbuild" "$R/src/terminal/3d/main.js" --bundle --minify --format=iife --target=es2020 \
  --charset=utf8 --legal-comments=none \
  --banner:js="/* Interior de la terminal 3D: archivo armado desde src/terminal/3d con tools/terminal3d.sh. Incluye three.js r188 (licencia MIT, (c) three.js authors). */" \
  --outfile="$R/terminal/terminal3d.js"
