#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"
PROJECT_DIR="$(pwd -P)"
PORT="${PORT:-3000}"
WEB_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"
DIST_DIR="$PROJECT_DIR/dist"

run_timed() {
  echo "[$(date -u +%H:%M:%S)] $*"
  /usr/bin/time -p "$@"
}

run_timed mkdir -p "$DIST_DIR" "$WEB_DIR"
run_timed mkdir -p "$DIST_DIR"

# This static app has no dependency or framework build step. Copy the deployable
# assets into the project directory and serve the same files through server.js,
# which also preserves the WebSocket room implementation.
run_timed cp -f index.html "$DIST_DIR/index.html"

/usr/bin/printf '{"project":"%s","directory":"%s"}\n' "$PROJECT_DIR" "$DIST_DIR" > "$WEB_DIR/deployment-output.json"

echo "[$(date -u +%H:%M:%S)] Starting MONO DUEL on 0.0.0.0:$PORT"
exec /usr/bin/time -p node server.js
