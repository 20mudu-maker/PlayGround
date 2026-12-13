#!/usr/bin/env bash
set -euo pipefail

timed() {
  echo "[timed] $*"
  /usr/bin/time -p "$@"
}

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

PORT="${PORT:-3000}"
export PORT

BUILD_DIR="$PROJECT_DIR/dist"
mkdir -p "$BUILD_DIR"

timed rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR"
timed cp -a "$PROJECT_DIR/index.html" "$BUILD_DIR/index.html"

WEB_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"
timed mkdir -p "$WEB_DIR"
printf '{"project":"%s","directory":"%s"}\n' "$PROJECT_DIR" "$BUILD_DIR" > "$WEB_DIR/deployment-output.json"

if [[ -f "$PROJECT_DIR/package-lock.json" ]]; then
  timed npm ci --ignore-scripts
elif [[ -f "$PROJECT_DIR/package.json" ]]; then
  timed npm install --ignore-scripts
fi

exec /usr/bin/time -p node "$PROJECT_DIR/server.js"
