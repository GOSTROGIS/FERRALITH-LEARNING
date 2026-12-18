#!/bin/sh
# Build the Ferralith Learning edition of Shape Canvas into site/.
# Usage: sh apps/shape-canvas/build.sh <legacy shape-canvas folder> <three.js r170 npm package folder>
set -e
APP=$(cd "$(dirname "$0")" && pwd)
python3 "$APP/tools/rebrand.py" "$1"
V="$APP/site/vendor/three"
cp "$2/build/three.module.min.js" "$V/"
cp "$2/examples/jsm/environments/RoomEnvironment.js" "$V/addons/environments/"
cp "$2/LICENSE" "$V/LICENSE"
python3 "$APP/tools/native-assets.py"
python3 "$APP/../tools/package_pwa.py" "$APP/site" "Shape Canvas" "Shape Canvas" \
  "Draw, measure, unfold and export flat shapes and 3D solids, with dimensions, formulas and nets."
node "$APP/tests/test-keyboard.cjs"
