#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

run_timed() {
  local label="$1"
  shift
  echo "+ [$label] $*"
  local start=$SECONDS
  "$@"
  echo "[$label] completed in $((SECONDS - start))s"
}

PORT="${PORT:-3000}"
export PORT

run_timed "build static app" bash -c 'mkdir -p dist && cp index.html dist/index.html'

if [[ -f package.json ]]; then
  run_timed "install dependencies" npm install --no-audit --no-fund
  if node -e 'const p=require("./package.json");process.exit(p.scripts&&p.scripts.build?0:1)' 2>/dev/null; then
    run_timed "build project" npm run build
  fi
fi

WEB_METADATA_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"
mkdir -p "$WEB_METADATA_DIR"
run_timed "write deployment metadata" node -e 'const fs=require("fs");const project=process.env.PROJECT_DIR||process.cwd();const dir=require("path").join(project,"dist");fs.writeFileSync(process.env.OPENCODE_WEB_DIR+"/deployment-output.json",JSON.stringify({project,directory:dir}))' 

run_timed "validate static directory" test -f "$PROJECT_DIR/dist/index.html"

echo "MONO DUEL server on $PORT"
exec node server.js
