#!/bin/sh
# Copy the built CNC workshop into the ferralith.com site repo at learning/apps/cnc-workshop/.
# Usage: sh apps/cnc-workshop/tools/deploy_to_site.sh <ferralith site repo>
set -e
APP=$(cd "$(dirname "$0")/.." && pwd)
DEST="$1/learning/apps/cnc-workshop"
[ -f "$1/CNAME" ] || { echo "not the site repo: $1" >&2; exit 1; }
[ -f "$APP/site/training-projects-library.js" ] || { echo "build the CNC workshop first" >&2; exit 1; }
rm -rf "$DEST" && mkdir -p "$DEST" && cp -R "$APP/site/." "$DEST/"
echo "copied $(find "$DEST" -type f | wc -l) files to $DEST"
