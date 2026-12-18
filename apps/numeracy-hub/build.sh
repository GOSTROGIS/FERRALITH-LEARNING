#!/bin/sh
# Build the Ferralith Learning Numeracy Hub and the stand-alone CNC workshop it opens.
# Usage: sh apps/numeracy-hub/build.sh <legacy repo root> <three.js package dir> <occt-import-js package dir>
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
CNC="$HERE/../cnc-workshop"
python3 "$HERE/tools/build_bundle.py" "$1" "$2"
python3 "$CNC/tools/build_standalone.py" "$3"
python3 "$HERE/../tools/package_pwa.py" "$HERE/site" "Numeracy Hub · Ferralith Learning" "Numeracy Hub" \
  "Trades math practice with worked calculator keys, shapes, plates, the HVAC/R Lab and the CNC workshop." \
  "bcbc-part-9/,fabrication/study-guides/audio/,textbook/"
python3 "$HERE/../tools/package_pwa.py" "$CNC/site" "CNC workshop · Ferralith Learning" "CNC workshop" \
  "3D CNC mill and lathe simulator with a manual program builder, project demonstrations and CAD imports." \
  "samples/,vendor/,programs/projects/" own-fonts
