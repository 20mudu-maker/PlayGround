#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="${PROJECT_DIR:-$(cd "$(dirname "$0")" && pwd)}"
cd "$PROJECT_DIR"
PROJECT_DIR="$(/usr/bin/time -p pwd -P)"
PORT="${PORT:-3000}"
export PORT

STATIC_DIR="$PROJECT_DIR"
if [[ -f package.json ]]; then
  if [[ -f package-lock.json ]]; then
    /usr/bin/time -p npm ci
  else
    /usr/bin/time -p npm install
  fi
  if node -e "process.exit(require('./package.json').scripts?.build ? 0 : 1)"; then
    /usr/bin/time -p npm run build
  fi
fi

if [[ ! -f "$STATIC_DIR/index.html" || ! -f "$PROJECT_DIR/server.js" ]]; then
  echo "Expected index.html and server.js in $PROJECT_DIR" >&2
  exit 1
fi

metadata_dir="${OPENCODE_WEB_DIR:-${RUNNER_TEMP:-/tmp}/omgithub-web}"
/usr/bin/time -p mkdir -p "$metadata_dir"
metadata_tmp="$metadata_dir/.deployment-output.$$"
/usr/bin/time -p node -e 'const fs=require("fs"); fs.writeFileSync(process.argv[1], JSON.stringify({project:process.argv[2],directory:process.argv[3]})+"\n")' "$metadata_tmp" "$PROJECT_DIR" "$STATIC_DIR"
/usr/bin/time -p mv -f "$metadata_tmp" "$metadata_dir/deployment-output.json"
/usr/bin/time -p node -e 'const fs=require("fs"); const p=process.argv[1]; const v=JSON.parse(fs.readFileSync(p,"utf8")); if(!v.project||!v.directory||!v.directory.startsWith(process.argv[2]+"/")&&v.directory!==process.argv[2]) throw new Error("Invalid deployment metadata")' "$metadata_dir/deployment-output.json" "$PROJECT_DIR"

exec /usr/bin/time -p node "$PROJECT_DIR/server.js"
