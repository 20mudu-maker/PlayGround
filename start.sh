#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="${PROJECT_DIR:-$(cd "$(dirname "$0")" && pwd)}"
PORT="${PORT:-3000}"
DEPLOYMENT_OUTPUT="/home/runner/work/_temp/omgithub-web/deployment-output.json"

cd "$PROJECT_DIR"
/usr/bin/time -p pwd

# This project is dependency-free and serves its static files directly from the project root.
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

export PROJECT_DIR PORT
/usr/bin/time -p node -e 'const fs=require("node:fs");const path=require("node:path");const output=process.argv[1];const project=process.env.PROJECT_DIR;fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify({project,directory:project}));' "$DEPLOYMENT_OUTPUT"

exec /usr/bin/time -p node server.js
