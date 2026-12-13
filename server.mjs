import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const port = Number(process.env.PORT || 3000);
const indexFile = fileURLToPath(new URL('./index.html', import.meta.url));
const rooms = new Map();

const json = (res, status, body) => {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS'
  });
  res.end(JSON.stringify(body));
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (req.method === 'OPTIONS') {
    json(res, 204, {});
    return;
  }

  if (url.pathname === '/api/rooms' && req.method === 'GET') {
    json(res, 200, { rooms: [...rooms.values()] });
    return;
  }

  if (url.pathname === '/api/rooms' && req.method === 'POST') {
    try {
      let body = '';
      for await (const chunk of req) body += chunk;
      const room = JSON.parse(body);
      if (!room.code || !room.name || !room.host) throw new Error('Invalid room');
      rooms.set(room.code, {
        code: String(room.code).slice(0, 6),
        name: String(room.name).slice(0, 40),
        host: String(room.host).slice(0, 40),
        players: '1 / 2',
        rank: 'CASUAL'
      });
      json(res, 201, { room: rooms.get(room.code) });
    } catch {
      json(res, 400, { error: 'Invalid room' });
    }
    return;
  }

  if (url.pathname.startsWith('/api/rooms/') && req.method === 'DELETE') {
    const code = decodeURIComponent(url.pathname.slice('/api/rooms/'.length));
    rooms.delete(code);
    json(res, 200, { deleted: code });
    return;
  }

  if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
    try {
      const html = await readFile(indexFile);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(html);
    } catch {
      res.writeHead(404); res.end('Not found');
    }
    return;
  }

  res.writeHead(404); res.end('Not found');
});

server.listen(port, '0.0.0.0', () => {
  console.log(`MONOCLONE server listening on http://0.0.0.0:${port}`);
});
