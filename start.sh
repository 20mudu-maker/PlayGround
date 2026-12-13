#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
export PORT
BUILD_DIR="$PROJECT_DIR/dist"

run() {
  /usr/bin/time -p "$@"
}

# Install and build only when this project declares a package-based build.
if [[ -f "$PROJECT_DIR/package.json" ]]; then
  run npm install --no-audit --no-fund
  if node -e "const p=require('./package.json');process.exit(p.scripts&&p.scripts.build?0:1)"; then
    run npm run build
  fi
fi

# This project is a standalone HTML app; dist is its self-contained static build.
run mkdir -p "$BUILD_DIR"
if [[ ! -f "$BUILD_DIR/index.html" || "$PROJECT_DIR/index.html" -nt "$BUILD_DIR/index.html" ]]; then
  run cp "$PROJECT_DIR/index.html" "$BUILD_DIR/index.html"
fi
run cp "$PROJECT_DIR/server.js" "$BUILD_DIR/server.js"

WEB_META_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"
run mkdir -p "$WEB_META_DIR"
run node -e 'const fs=require("fs");const path=require("path");const file=path.join(process.argv[1],"deployment-output.json");fs.writeFileSync(file,JSON.stringify({project:process.argv[2],directory:process.argv[3]}));' "$WEB_META_DIR" "$PROJECT_DIR" "$BUILD_DIR"

cd "$BUILD_DIR"
exec /usr/bin/time -p node server.js
