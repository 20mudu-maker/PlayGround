#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

for pid in $(pgrep -f "node server.js" || true); do
  if [ "$pid" != "$$" ]; then kill "$pid" 2>/dev/null || true; fi
done
sleep 0.2
exec node server.js
