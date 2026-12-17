import { createServer } from 'node:http';
import { createServer as createSecureServer } from 'node:https';
import { execFile, execFileSync } from 'node:child_process';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';
import { WebSocketServer } from 'ws';

const ROOT = dirname(fileURLToPath(import.meta.url));
const STATE = join(ROOT, 'out');
const LOCAL_PORT = Number(process.env.TETHER_PORT || 8770);
const PHONE_PORT = LOCAL_PORT + 1;
const MAX_PHONES = 6;
const MAX_MESSAGE = 4096;

const MOUNTS = [
  ['/vendor/three/addons/', join(ROOT, 'node_modules/three/examples/jsm')],
  ['/vendor/three/', join(ROOT, 'node_modules/three/build')],
  ['/vendor/vision/', join(ROOT, 'node_modules/@mediapipe/tasks-vision')],
  ['/models/', join(ROOT, 'models')],
  ['/', join(ROOT, 'public')],
];
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml',
};

function lanAddress() {
  const found = Object.entries(networkInterfaces())
    .filter(([name]) => /^en\d/.test(name))
    .flatMap(([, list]) => list)
    .filter((a) => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.'));
  return found[0]?.address ?? null;
}

function certificateFor(ip) {
  mkdirSync(STATE, { recursive: true });
  const key = join(STATE, 'key.pem');
  const cert = join(STATE, 'cert.pem');
  const marker = join(STATE, 'cert-for.txt');
  const fresh = existsSync(cert) && existsSync(marker)
    && readFileSync(marker, 'utf8') === ip
    && Date.now() - statSync(cert).mtimeMs < 300 * 864e5;
  if (!fresh) {
    // iOS refuses certificates without a SAN or valid for more than 825 days.
    execFileSync('openssl', [
      'req', '-x509', '-newkey', 'rsa:2048', '-sha256', '-nodes', '-days', '365',
      '-keyout', key, '-out', cert, '-subj', '/CN=Tether',
      '-addext', `subjectAltName=IP:${ip},DNS:localhost`,
      '-addext', 'extendedKeyUsage=serverAuth',
    ], { stdio: 'ignore' });
    execFileSync('chmod', ['600', key]);
    writeFileSync(marker, ip);
  }
  return { key: readFileSync(key), cert: readFileSync(cert) };
}

function joinToken() {
  mkdirSync(STATE, { recursive: true });
  const file = join(STATE, 'token.txt');
  if (!existsSync(file)) writeFileSync(file, randomBytes(9).toString('base64url'), { mode: 0o600 });
  return readFileSync(file, 'utf8').trim();
}

const ip = lanAddress();
const token = joinToken();
const phoneUrl = ip ? `https://${ip}:${PHONE_PORT}/phone.html?k=${token}` : null;

function tokenMatches(given) {
  const a = Buffer.from(String(given ?? ''));
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

function sendFile(res, pathname) {
  const [prefix, base] = MOUNTS.find(([p]) => pathname.startsWith(p));
  const file = normalize(join(base, pathname.slice(prefix.length)));
  if (!file.startsWith(base + sep) || !existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404).end('not found');
    return;
  }
  const cacheable = prefix !== '/';
  res.writeHead(200, {
    'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
    'content-length': statSync(file).size,
    'cache-control': cacheable ? 'public, max-age=86400' : 'no-store',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
  });
  createReadStream(file).pipe(res);
}

const macs = new Set();
const phones = new Map();
let airpods = null;

const toMac = (message) => {
  const text = JSON.stringify(message);
  for (const ws of macs) if (ws.readyState === 1) ws.send(text);
};
const cleanName = (value) => String(value ?? '').replace(/[^\p{L}\p{N} .\-+]/gu, '').slice(0, 24) || 'Phone';

function freeSlot() {
  const used = new Set([...phones.values()].map((p) => p.slot));
  for (let i = 0; i < MAX_PHONES; i++) if (!used.has(i)) return i;
  return -1;
}

function addPhone(id, name, send) {
  const previous = phones.get(id);
  if (previous) {
    clearTimeout(previous.leaving);
    Object.assign(previous, { send, leaving: null, name: cleanName(name) });
  } else {
    const slot = freeSlot();
    if (slot < 0) return null;
    phones.set(id, { id, slot, send, name: cleanName(name), leaving: null });
  }
  const phone = phones.get(id);
  send({ t: 'welcome', slot: phone.slot });
  toMac({ t: 'join', id, slot: phone.slot, name: phone.name });
  return phone;
}

function phoneGone(id, send) {
  const phone = phones.get(id);
  if (!phone || phone.send !== send) return;
  phone.leaving = setTimeout(() => {
    phones.delete(id);
    toMac({ t: 'leave', id });
  }, 4000);
}

function relayFromPhone(id, message) {
  if (!phones.has(id) || !['s', 'tap', 'recenter'].includes(message?.t)) return;
  toMac({ ...message, id });
}

function relayFromMac(message) {
  if (message?.t === 'quit-airpods') return airpods?.close();
  if (typeof message?.id === 'string') phones.get(message.id)?.send(message);
}

const parse = (data) => {
  try { return JSON.parse(data); } catch { return null; }
};
const validId = (id) => typeof id === 'string' && /^[a-z0-9]{8,24}$/i.test(id);

const socketServer = () => new WebSocketServer({ noServer: true, maxPayload: MAX_MESSAGE });
const macSockets = socketServer();
const airpodsSockets = socketServer();
const phoneSockets = socketServer();

macSockets.on('connection', (ws) => {
  macs.add(ws);
  ws.send(JSON.stringify({ t: 'config', phoneUrl, airpods: Boolean(airpods) }));
  for (const p of phones.values()) ws.send(JSON.stringify({ t: 'join', id: p.id, slot: p.slot, name: p.name }));
  ws.on('message', (data) => relayFromMac(parse(data)));
  ws.on('close', () => macs.delete(ws));
  ws.on('error', () => ws.terminate());
});

airpodsSockets.on('connection', (ws) => {
  airpods?.close();
  airpods = ws;
  ws.on('message', (data) => {
    const m = parse(data);
    if (m?.t === 'head' || m?.t === 'airpods') toMac(m);
  });
  ws.on('close', () => {
    if (airpods !== ws) return;
    airpods = null;
    toMac({ t: 'airpods', state: 'closed' });
  });
  ws.on('error', () => ws.terminate());
});

phoneSockets.on('connection', (ws, id, name) => {
  const send = (m) => ws.readyState === 1 && ws.send(JSON.stringify(m));
  if (!addPhone(id, name, send)) return ws.close(4001, 'full');
  ws.on('message', (data) => relayFromPhone(id, parse(data)));
  ws.on('close', () => phoneGone(id, send));
  ws.on('error', () => ws.terminate());
});

const reject = (socket) => socket.end('HTTP/1.1 403 Forbidden\r\nconnection: close\r\n\r\n');

const localHosts = new Set([`localhost:${LOCAL_PORT}`, `127.0.0.1:${LOCAL_PORT}`]);
const fromThisPage = (req) => {
  const { origin, host } = req.headers;
  return localHosts.has(host) && (!origin || localHosts.has(origin.replace('http://', '')));
};

function launchAirpods(res) {
  const app = join(ROOT, 'airpods/Tether AirPods.app');
  if (!existsSync(app)) {
    res.writeHead(409).end('not built');
    return;
  }
  // Opened as its own app so macOS shows the motion prompt for it, not for the terminal.
  execFile('open', ['-n', '-g', app, '--args', String(LOCAL_PORT)], (error) => {
    res.writeHead(error ? 500 : 204).end();
  });
}

const local = createServer(async (req, res) => {
  if (!localHosts.has(req.headers.host)) return res.writeHead(403).end();
  const { pathname } = new URL(req.url, 'http://localhost');
  if (pathname === '/api/airpods' && req.method === 'POST') {
    return fromThisPage(req) && !airpods ? launchAirpods(res) : res.writeHead(airpods ? 204 : 403).end();
  }
  if (pathname === '/api/qr.svg') {
    if (!phoneUrl) return res.writeHead(503).end();
    const svg = await QRCode.toString(phoneUrl, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' });
    return res.writeHead(200, { 'content-type': TYPES['.svg'], 'cache-control': 'no-store' }).end(svg);
  }
  sendFile(res, pathname === '/' ? '/mac.html' : pathname);
});
local.on('upgrade', (req, socket, head) => {
  if (!fromThisPage(req)) return reject(socket);
  const { pathname } = new URL(req.url, 'http://localhost');
  const target = { '/ws/mac': macSockets, '/ws/airpods': airpodsSockets }[pathname];
  if (!target) return reject(socket);
  target.handleUpgrade(req, socket, head, (ws) => target.emit('connection', ws));
});

function readBody(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > MAX_MESSAGE) { req.destroy(); resolve(null); }
    });
    req.on('end', () => resolve(parse(body)));
    req.on('error', () => resolve(null));
  });
}

async function handlePhoneRequest(req, res) {
  const url = new URL(req.url, 'https://localhost');
  const id = url.searchParams.get('id');
  if (url.pathname === '/up' || url.pathname === '/down') {
    if (!tokenMatches(url.searchParams.get('k')) || !validId(id)) return res.writeHead(403).end();
    if (url.pathname === '/up') {
      relayFromPhone(id, await readBody(req));
      return res.writeHead(204).end();
    }
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
    const send = (m) => res.write(`data: ${JSON.stringify(m)}\n\n`);
    if (!addPhone(id, url.searchParams.get('name'), send)) {
      send({ t: 'full' });
      return res.end();
    }
    return res.on('close', () => phoneGone(id, send));
  }
  if (url.pathname === '/') return res.writeHead(404).end();
  sendFile(res, url.pathname);
}

if (ip) {
  const secure = createSecureServer(certificateFor(ip), handlePhoneRequest);
  secure.on('upgrade', (req, socket, head) => {
    const url = new URL(req.url, 'https://localhost');
    const id = url.searchParams.get('id');
    if (url.pathname !== '/ws/phone' || !tokenMatches(url.searchParams.get('k')) || !validId(id)) return reject(socket);
    phoneSockets.handleUpgrade(req, socket, head, (ws) => {
      phoneSockets.emit('connection', ws, id, url.searchParams.get('name'));
    });
  });
  secure.listen(PHONE_PORT, '0.0.0.0');
}

for (const wss of [macSockets, phoneSockets, airpodsSockets]) {
  setInterval(() => {
    for (const ws of wss.clients) {
      if (ws.missedPong) { ws.terminate(); continue; }
      ws.missedPong = true;
      ws.once('pong', () => { ws.missedPong = false; });
      ws.ping();
    }
  }, 5000).unref();
}

local.listen(LOCAL_PORT, '127.0.0.1', () => {
  console.log(`Mac:    http://localhost:${LOCAL_PORT}`);
  console.log(phoneUrl ? `Phones: ${phoneUrl}` : 'Phones: no Wi-Fi address found, connect to a network and restart');
});

const stop = () => { airpods?.close(); process.exit(0); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
