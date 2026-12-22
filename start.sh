#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
export PORT
OPENCODE_WEB_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"
mkdir -p "$OPENCODE_WEB_DIR"

# This project is a self-contained static game; no package installation or compilation is needed.
# Retain a conventional install/build path if package metadata is added later.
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

STATIC_DIR="$PROJECT_DIR"
if [[ -d "$PROJECT_DIR/dist" && -f "$PROJECT_DIR/dist/index.html" ]]; then
  STATIC_DIR="$PROJECT_DIR/dist"
fi
/usr/bin/time -p node -e 'const fs=require("fs"); const p=process.argv[1]; fs.mkdirSync(require("path").dirname(p),{recursive:true}); fs.writeFileSync(p,JSON.stringify({project:process.argv[2],directory:process.argv[3]}))' \
  "$OPENCODE_WEB_DIR/deployment-output.json" "$PROJECT_DIR" "$STATIC_DIR"
/usr/bin/time -p test -f "$STATIC_DIR/index.html"
printf 'Serving static project from %s on port %s\n' "$STATIC_DIR" "$PORT"
if [[ "$STATIC_DIR" == "$PROJECT_DIR" && -f "$PROJECT_DIR/server.js" ]]; then
  exec /usr/bin/time -p node "$PROJECT_DIR/server.js"
fi
exec /usr/bin/time -p node -e '
const http=require("http"),fs=require("fs"),path=require("path");
const root=path.resolve(process.argv[1]);
const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json; charset=utf-8",".png":"image/png",".jpg":"image/jpeg",".svg":"image/svg+xml"};
http.createServer((req,res)=>{let pathname;try{pathname=decodeURIComponent(new URL(req.url,"http://localhost").pathname)}catch{res.writeHead(400).end();return}
let file=path.resolve(root,"."+pathname);if(!file.startsWith(root+path.sep)&&file!==root){res.writeHead(403).end();return}
fs.stat(file,(err,stat)=>{if(!err&&stat.isDirectory())file=path.join(file,"index.html");fs.readFile(file,(error,data)=>{if(error){res.writeHead(404).end("Not found");return}res.writeHead(200,{"Content-Type":types[path.extname(file)]||"application/octet-stream"});res.end(data)})})
}).listen(Number(process.env.PORT||3000),"0.0.0.0",()=>console.log("Static server on "+(process.env.PORT||3000)));
' "$STATIC_DIR"
