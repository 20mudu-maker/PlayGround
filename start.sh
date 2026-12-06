#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"

if command -v npm >/dev/null 2>&1 && [[ -f package.json ]]; then
  /usr/bin/time -p npm install
  /usr/bin/time -p npm run build
fi

mkdir -p "$PROJECT_DIR/dist"
cp -f index.html styles.css game.js "$PROJECT_DIR/dist/"

WEB_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"
mkdir -p "$WEB_DIR"
export PROJECT_DIR WEB_DIR PORT
node -e 'const fs=require("fs"); const dir=process.env.PROJECT_DIR||process.cwd(); fs.writeFileSync(process.env.WEB_DIR+"/deployment-output.json", JSON.stringify({project:dir,directory:dir+"/dist"}))'

exec /usr/bin/time -p node serve-static.mjs
