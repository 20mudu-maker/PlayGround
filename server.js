const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const port = Number(process.env.PORT || 3000);
const staticDir = fs.existsSync(path.join(__dirname, 'dist', 'index.html'))
  ? path.join(__dirname, 'dist')
  : __dirname;
const rooms = new Map();

function broadcast(code, message, except) {
  const room = rooms.get(code);
  if (!room) return;
  for (const client of room.clients) {
    if (client !== except && client.readyState === 1) client.send(JSON.stringify(message));
  }
}

function createState(code) {
  return {
    code,
    players: [],
    started: false,
    turn: 1,
    phase: 0,
    first: null,
    playerStates: {}
  };
}

function roomList() {
  return [...rooms.entries()].map(([code, room]) => ({
    code,
    players: room.players.length,
    started: room.started
  })).sort((a, b) => b.code.localeCompare(a.code));
}

function broadcastRoomList() {
  const message = JSON.stringify({ type: 'roomList', rooms: roomList() });
  for (const room of rooms.values()) {
    for (const client of room.clients) {
      if (client.readyState === 1) client.send(message);
    }
  }
  for (const client of lobbyClients) {
    if (client.readyState === 1) client.send(message);
  }
}

const lobbyClients = new Set();

const server = http.createServer((req, res) => {
  const url = req.url === '/' ? '/index.html' : req.url;
  const file = path.resolve(staticDir, '.' + path.normalize(url).replace(/^\/+/, '/'));
  if (!file.startsWith(staticDir + path.sep) && file !== staticDir) return res.writeHead(403).end();
  fs.readFile(file, (err, data) => {
    if (err) return res.writeHead(404).end('Not found');
    const type = file.endsWith('.html') ? 'text/html' : file.endsWith('.js') ? 'text/javascript' : 'application/octet-stream';
    res.writeHead(200, {'Content-Type': type});
    res.end(data);
  });
});

server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (!key) return socket.destroy();
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');

  const client = {
    socket,
    readyState: 1,
    code: null,
    playerId: null,
    send(data) { socket.write(frame(Buffer.from(data))); }
  };
  let buffer = Buffer.alloc(0);

  socket.on('data', chunk => {
    buffer = Buffer.concat([buffer, chunk]);
    while (buffer.length >= 2) {
      let i = 0;
      const b1 = buffer[i++], b2 = buffer[i++];
      const opcode = b1 & 15;
      let length = b2 & 127;
      if (length === 126) { if (buffer.length < i + 2) return; length = buffer.readUInt16BE(i); i += 2; }
      else if (length === 127) { if (buffer.length < i + 8) return; length = Number(buffer.readBigUInt64BE(i)); i += 8; }
      if ((b2 & 128) === 0) return;
      if (buffer.length < i + 4 + length) return;
      const mask = buffer.subarray(i, i + 4); i += 4;
      const payload = buffer.subarray(i, i + length);
      for (let n = 0; n < payload.length; n++) payload[n] ^= mask[n % 4];
      buffer = buffer.subarray(i + length);

      if (opcode === 8) { leave(client); socket.end(); return; }
      if (opcode === 9) { socket.write(frame(payload, 10)); continue; }
      if (opcode !== 1) continue;
      try { handle(client, JSON.parse(payload.toString())); } catch (_) {}
    }
  });

  socket.on('close', () => leave(client));
  socket.on('end', () => leave(client));
  socket.on('error', () => leave(client));
});

function frame(payload, opcode = 1) {
  const size = payload.length;
  let header;
  if (size < 126) { header = Buffer.from([0x80 | opcode, size]); }
  else if (size < 65536) { header = Buffer.alloc(4); header[0]=0x80|opcode; header[1]=126; header.writeUInt16BE(size,2); }
  else { header = Buffer.alloc(10); header[0]=0x80|opcode; header[1]=127; header.writeBigUInt64BE(BigInt(size),2); }
  return Buffer.concat([header, payload]);
}

function handle(client, msg) {
  if (msg.type === 'list') {
    lobbyClients.add(client);
    return client.send(JSON.stringify({type:'roomList',rooms:roomList()}));
  }
  if (msg.type === 'create') {
    let code;
    do code = String(Math.floor(100000 + Math.random() * 900000)); while (rooms.has(code));
    const room = createState(code); room.clients = new Set([client]); rooms.set(code, room);
    client.code = code; client.playerId = 'p1'; room.players.push('p1'); room.playerStates.p1 = {lp:8000,hand:[],field:[null,null,null,null]};
    lobbyClients.delete(client);
    client.send(JSON.stringify({type:'room',code,playerId:'p1',players:1}));
    broadcastRoomList();
  }
  if (msg.type === 'join') {
    const code = String(msg.code || '').replace(/\D/g,'').slice(0,6);
    const room = rooms.get(code);
    if (!room) return client.send(JSON.stringify({type:'error',message:'ルームが見つかりません'}));
    if (room.players.length >= 2) return client.send(JSON.stringify({type:'error',message:'ルームは満員です'}));
    if (client.code === code) return;
    room.clients.add(client); client.code = code; client.playerId = 'p2'; room.players.push('p2'); room.playerStates.p2 = {lp:8000,hand:[],field:[null,null,null,null]};
    lobbyClients.delete(client);
    client.send(JSON.stringify({type:'room',code,playerId:'p2',players:2}));
    broadcast(code, {type:'players',players:2}, client);
    broadcastRoomList();
  }
  if (msg.type === 'start') {
    const room = rooms.get(client.code);
    if (!room || room.players.length !== 2) return;
    if (!room.started) {
      room.started = true;
      room.first = Math.random() < .5 ? 'p1' : 'p2';
      room.turn = 1; room.phase = 0;
    }
    broadcast(client.code, {type:'started',state:room}, null);
    broadcastRoomList();
  }
  if (msg.type === 'state') {
    const room = rooms.get(client.code);
    if (!room) return;
    room.state = msg.state;
    broadcast(client.code, {type:'state',state:msg.state,from:client.playerId}, client);
  }
  if (msg.type === 'action') {
    const room = rooms.get(client.code);
    if (!room) return;
    broadcast(client.code, {type:'action',action:msg.action,from:client.playerId}, client);
  }
}

function leave(client) {
  lobbyClients.delete(client);
  if (!client.code) return;
  const room = rooms.get(client.code);
  if (!room) return;
  room.clients.delete(client);
  room.players = room.players.filter(id => id !== client.playerId);
  if (room.clients.size === 0) {
    rooms.delete(client.code);
  } else {
    broadcast(client.code, {type:'players',players:room.players.length});
  }
  broadcastRoomList();
}

server.listen(port, '0.0.0.0', () => console.log('MONO DUEL server on ' + port));
