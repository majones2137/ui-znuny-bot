import express from 'express';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import jwt from 'jsonwebtoken';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SETTINGS_PATH = join(__dirname, '../data/settings.json');
const SECRET = process.env.JWT_SECRET || 'changeme-secret-key';

const UI_USERS = {
  admin: process.env.UI_PASSWORD || 'admin123'
};

const app = express();
const httpServer = createServer(app);
const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(cookieParser());

function loadSettings() {
  if (!existsSync(SETTINGS_PATH)) return getDefaultSettings();
  try { return JSON.parse(readFileSync(SETTINGS_PATH, 'utf8')); }
  catch { return getDefaultSettings(); }
}

function saveSettings(s) {
  writeFileSync(SETTINGS_PATH, JSON.stringify(s, null, 2));
}

function getDefaultSettings() {
  return {
    profiles: {
      dawid: { login: '', password: '' },
      wojtek: { login: '', password: '' }
    },
    refreshInterval: 10,
    targetQueue: '',
    keywords: ['gwarancja']
  };
}

// --- State ---
let serviceState = {
  running: false,
  activeProfile: null,
  startedAt: null,
  stats: { total: 0, today: 0, session: 0 },
  history: []
};

// --- Auth middleware ---
function authMiddleware(req, res, next) {
  const token = req.cookies?.token || req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Unauthorized' });
  }
}

// --- WebSocket broadcast ---
const clients = new Set();

wss.on('connection', (ws, req) => {
  const url = new URL(req.url, 'http://localhost');
  const token = url.searchParams.get('token');
  try {
    jwt.verify(token, SECRET);
  } catch {
    ws.close(1008, 'Unauthorized');
    return;
  }
  clients.add(ws);
  ws.send(JSON.stringify({ type: 'connected', message: 'Połączono z panelem' }));
  ws.on('close', () => clients.delete(ws));
});

function broadcast(type, payload) {
  const msg = JSON.stringify({ type, ...payload, ts: new Date().toISOString() });
  for (const ws of clients) {
    if (ws.readyState === 1) ws.send(msg);
  }
}

function log(level, message) {
  broadcast('log', { level, message });
}

// --- Routes ---

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  if (!UI_USERS[username] || UI_USERS[username] !== password) {
    return res.status(401).json({ error: 'Nieprawidłowy login lub hasło' });
  }
  const token = jwt.sign({ username }, SECRET, { expiresIn: '24h' });
  res.cookie('token', token, { httpOnly: true, maxAge: 86400000 });
  res.json({ ok: true, token });
});

app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ ok: true });
});

app.get('/api/status', authMiddleware, (req, res) => {
  res.json(serviceState);
});

app.post('/api/service/start', authMiddleware, (req, res) => {
  const { profile } = req.body;
  if (!['dawid', 'wojtek'].includes(profile)) {
    return res.status(400).json({ error: 'Nieprawidłowy profil' });
  }
  if (serviceState.running) {
    return res.status(409).json({ error: 'Usługa już działa' });
  }
  serviceState.running = true;
  serviceState.activeProfile = profile;
  serviceState.startedAt = new Date().toISOString();
  serviceState.stats.session = 0;
  log('info', `Usługa uruchomiona — profil: ${profile}`);
  broadcast('status', { running: true, activeProfile: profile });
  res.json({ ok: true });
});

app.post('/api/service/stop', authMiddleware, (req, res) => {
  if (!serviceState.running) {
    return res.status(409).json({ error: 'Usługa nie działa' });
  }
  serviceState.running = false;
  serviceState.activeProfile = null;
  serviceState.startedAt = null;
  log('warn', 'Usługa zatrzymana');
  broadcast('status', { running: false, activeProfile: null });
  res.json({ ok: true });
});

app.get('/api/settings', authMiddleware, (req, res) => {
  res.json(loadSettings());
});

app.post('/api/settings', authMiddleware, (req, res) => {
  const current = loadSettings();
  const updated = { ...current, ...req.body };
  saveSettings(updated);
  log('info', 'Ustawienia zostały zapisane');
  res.json({ ok: true });
});

app.get('/api/history', authMiddleware, (req, res) => {
  res.json(serviceState.history);
});

// Mock: simulate catching an order (for testing UI)
app.post('/api/debug/catch', authMiddleware, (req, res) => {
  const entry = {
    id: `#${Math.floor(Math.random() * 90000 + 10000)}`,
    ts: new Date().toISOString(),
    profile: serviceState.activeProfile || 'dawid',
    queue: loadSettings().targetQueue || 'Kolejka główna'
  };
  serviceState.history.unshift(entry);
  serviceState.stats.total++;
  serviceState.stats.today++;
  serviceState.stats.session++;
  log('success', `Złapano zlecenie z gwarancją: ${entry.id}`);
  broadcast('catch', { entry, stats: serviceState.stats });
  res.json({ ok: true, entry });
});

const PORT = process.env.PORT || 4000;
httpServer.listen(PORT, () => {
  console.log(`API działa na porcie ${PORT}`);
});
