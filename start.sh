#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PORT="${PORT:-3000}"
DIST_DIR="$PROJECT_DIR/dist"
DEPLOYMENT_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"
DEPLOYMENT_FILE="$DEPLOYMENT_DIR/deployment-output.json"

run() {
  /usr/bin/time -p "$@"
}

[[ "$PORT" =~ ^[0-9]+$ ]] || { echo "PORT must be numeric: $PORT" >&2; exit 1; }
run mkdir -p "$DIST_DIR" "$DEPLOYMENT_DIR"

# This project is dependency-free; install dependencies only when a manifest exists.
if [[ -f "$PROJECT_DIR/package.json" ]]; then
  run npm install --prefix "$PROJECT_DIR"
fi

run rm -rf "$DIST_DIR"
run mkdir -p "$DIST_DIR"
run cp "$PROJECT_DIR/index.html" "$DIST_DIR/index.html"
run cp "$PROJECT_DIR/server.js" "$DIST_DIR/server.js"

run node - "$PROJECT_DIR" "$DIST_DIR" "$DEPLOYMENT_FILE" <<'NODE'
const fs = require('fs');
const path = require('path');
const [project, directory, output] = process.argv.slice(2);
const metadata = {
  project: path.resolve(project),
  directory: path.resolve(directory)
};
fs.writeFileSync(output, JSON.stringify(metadata));
NODE

cd "$DIST_DIR"
export PORT
exec /usr/bin/time -p node server.js
