#!/usr/bin/env bash
# Renders RA-interview.html to "RA interview.pdf" with headless Chrome.
set -euo pipefail
cd "$(dirname "$0")"
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
"$CHROME" --headless=new --disable-gpu --no-pdf-header-footer \
  --print-to-pdf="RA interview.pdf" "file://$PWD/RA-interview.html" 2>/dev/null
echo "Wrote $PWD/RA interview.pdf"
