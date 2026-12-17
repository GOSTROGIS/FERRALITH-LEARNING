#!/bin/sh
# Build the Ferralith Learning Numeracy Hub.
# Usage: sh apps/numeracy-hub/build.sh <legacy repo root> <three.js package dir>
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
python3 "$HERE/tools/build_bundle.py" "$1" "$2"
python3 "$HERE/../tools/package_pwa.py" "$HERE/site" "Numeracy Hub · Ferralith Learning" "Numeracy Hub" \
  "Trades math practice with worked calculator keys, shapes, plates, the HVAC/R Lab and the CNC workshop." \
  "bcbc-part-9/,fabrication/study-guides/audio/,cnc/samples/,textbook/"
