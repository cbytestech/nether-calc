#!/bin/bash
# Desktop/Projects/nether-calc/nether-calc.sh
# Opens the Nether Calculator as a small app window (no tabs, no address bar).
DIR="$(cd "$(dirname "$0")" && pwd)"
exec chromium --ozone-platform=x11 --app="file://$DIR/index.html" --window-size=330,640 \
  --user-data-dir="$HOME/snap/chromium/common/nether-calc" --class=nether-calc "$@"
