import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';

const root = resolve(process.env.PROJECT_DIR || process.cwd(), 'dist');
const port = Number(process.env.PORT || 3000);
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','svg':'image/svg+xml'};
const server = createServer(async (req,res) => {
  try {
    const url = new URL(req.url || '/', 'http://localhost');
    let rel = decodeURIComponent(url.pathname === '/' ? 'index.html' : url.pathname).replace(/^[/\\]+/,'');
    rel = normalize(rel).replace(/^\.\.(?:[/\\]|$)/,'');
    const file = resolve(root, rel);
    if (!file.startsWith(root + '/') && file !== root) throw new Error('Not found');
    await stat(file);
    res.writeHead(200, {'content-type':types[extname(file)] || 'application/octet-stream','cache-control':'no-cache'});
    res.end(await readFile(file));
  } catch {
    res.writeHead(404, {'content-type':'text/plain'});res.end('Not found');
  }
});
server.listen(port,'0.0.0.0',()=>console.log(`Static Yu-Gi-Oh game serving ${root} on http://0.0.0.0:${port}`));
