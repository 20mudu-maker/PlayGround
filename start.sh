#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "$0")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
export PORT
BUILT_DIR="$PROJECT_DIR/dist"
OPENCODE_WEB_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"
DEPLOYMENT_FILE="$OPENCODE_WEB_DIR/deployment-output.json"

run() {
  /usr/bin/time -p "$@"
}

HAS_BUILD=false
if [[ -f package.json ]]; then
  if [[ -f package-lock.json ]]; then
    run npm ci
  else
    run npm install
  fi
  if run node -e "process.exit(require('./package.json').scripts?.build ? 0 : 1)"; then
    HAS_BUILD=true
    run npm run build
  fi
fi

run mkdir -p "$BUILT_DIR"
if [[ "$HAS_BUILD" != true ]]; then
  run cp "$PROJECT_DIR/index.html" "$BUILT_DIR/index.html"
fi
run cp "$PROJECT_DIR/server.js" "$BUILT_DIR/server.js"
run mkdir -p "$OPENCODE_WEB_DIR"
run node -e 'const fs = require("node:fs"); fs.writeFileSync(process.argv[1], JSON.stringify({project: process.argv[2], directory: process.argv[3]}) + "\n")' "$DEPLOYMENT_FILE" "$PROJECT_DIR" "$BUILT_DIR"

exec /usr/bin/time -p node "$BUILT_DIR/server.js"
