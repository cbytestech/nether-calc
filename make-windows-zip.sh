#!/bin/bash
# nether-calc/make-windows-zip.sh : builds minecraft-toolkit-windows.zip (app files + Windows launcher), one folder inside.
set -e; cd "$(dirname "$0")"
OUT="$PWD/minecraft-toolkit-windows.zip"; rm -f "$OUT"
cd ..; zip -q -r "$OUT" nether-calc -x 'nether-calc/.git/*' 'nether-calc/*.zip' 'nether-calc/nether-calc.sh' 'nether-calc/make-icon.py' 'nether-calc/make-windows-zip.sh' 'nether-calc/IDEAS.md'
echo "wrote $OUT"; unzip -l "$OUT" | tail -1
