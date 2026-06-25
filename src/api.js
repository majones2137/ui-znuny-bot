const BASE = '/api';

async function req(method, path, body) {
  const token = localStorage.getItem('token');
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  if (res.status === 401) {
    localStorage.removeItem('token');
    window.location.href = '/login';
    return;
  }
  return res.json();
}

export const api = {
  login: (username, password) => req('POST', '/auth/login', { username, password }),
  logout: () => req('POST', '/auth/logout'),
  status: () => req('GET', '/status'),
  start: (profile) => req('POST', '/service/start', { profile }),
  stop: () => req('POST', '/service/stop'),
  getSettings: () => req('GET', '/settings'),
  saveSettings: (data) => req('POST', '/settings', data),
  history: () => req('GET', '/history'),
  debugCatch: () => req('POST', '/debug/catch')
};

export function createWS(token, onMessage) {
  const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
  const host = window.location.host;
  const ws = new WebSocket(`${proto}://${host}/ws?token=${token}`);
  ws.onmessage = (e) => {
    try { onMessage(JSON.parse(e.data)); } catch {}
  };
  return ws;
}
