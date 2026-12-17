#!/bin/sh
# The CNC workshop is built together with Numeracy Hub, which writes the module this app starts from.
# Usage: sh apps/cnc-workshop/build.sh <legacy repo root> <three.js package dir> <occt-import-js package dir>
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
sh "$HERE/../numeracy-hub/build.sh" "$@"
