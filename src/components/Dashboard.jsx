import React, { useState, useEffect, useRef, useCallback } from 'react';
import Sidebar from './Sidebar.jsx';
import { api, createWS } from '../api.js';

const MAX_LOGS = 200;

function StatusBadge({ running }) {
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
      running ? 'bg-green-500/15 text-green-400' : 'bg-gray-500/15 text-gray-400'
    }`}>
      <span className={`w-1.5 h-1.5 rounded-full ${running ? 'bg-green-400 animate-pulse' : 'bg-gray-500'}`} />
      {running ? 'Aktywna' : 'Zatrzymana'}
    </span>
  );
}

function StatCard({ label, value, color = 'blue' }) {
  const colors = {
    blue: 'text-blue-400',
    green: 'text-green-400',
    purple: 'text-purple-400'
  };
  return (
    <div className="bg-surface-800 border border-surface-600 rounded-xl p-4">
      <div className={`text-2xl font-bold ${colors[color]}`}>{value}</div>
      <div className="text-xs text-gray-500 mt-1">{label}</div>
    </div>
  );
}

function LogLine({ log }) {
  const colors = {
    info: 'text-gray-300',
    warn: 'text-yellow-400',
    error: 'text-red-400',
    success: 'text-green-400',
    connected: 'text-blue-400'
  };
  const time = new Date(log.ts).toLocaleTimeString('pl-PL');
  return (
    <div className={`log-line ${colors[log.level] || 'text-gray-300'}`}>
      <span className="text-gray-600 select-none">{time} </span>
      {log.message}
    </div>
  );
}

export default function Dashboard({ token, onLogout }) {
  const [status, setStatus] = useState({ running: false, activeProfile: null, stats: { total: 0, today: 0, session: 0 } });
  const [logs, setLogs] = useState([]);
  const [history, setHistory] = useState([]);
  const [selectedProfile, setSelectedProfile] = useState('dawid');
  const [actionLoading, setActionLoading] = useState(false);
  const logsEndRef = useRef(null);
  const wsRef = useRef(null);

  const addLog = useCallback((entry) => {
    setLogs((prev) => [...prev.slice(-MAX_LOGS + 1), entry]);
  }, []);

  useEffect(() => {
    api.status().then((s) => { if (s) setStatus(s); });
    api.history().then((h) => { if (h) setHistory(h); });
  }, []);

  useEffect(() => {
    const ws = createWS(token, (msg) => {
      if (msg.type === 'log' || msg.type === 'connected') {
        addLog(msg);
      }
      if (msg.type === 'status') {
        setStatus((prev) => ({ ...prev, running: msg.running, activeProfile: msg.activeProfile }));
      }
      if (msg.type === 'catch') {
        setStatus((prev) => ({ ...prev, stats: msg.stats }));
        setHistory((prev) => [msg.entry, ...prev].slice(0, 50));
      }
    });
    wsRef.current = ws;
    return () => ws.close();
  }, [token, addLog]);

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const handleStart = async () => {
    setActionLoading(true);
    await api.start(selectedProfile);
    const s = await api.status();
    if (s) setStatus(s);
    setActionLoading(false);
  };

  const handleStop = async () => {
    setActionLoading(true);
    await api.stop();
    const s = await api.status();
    if (s) setStatus(s);
    setActionLoading(false);
  };

  return (
    <div className="flex min-h-screen">
      <Sidebar onLogout={onLogout} />

      <main className="flex-1 p-6 overflow-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-lg font-semibold text-white">Panel główny</h1>
            <p className="text-sm text-gray-500">Monitorowanie i zarządzanie usługą</p>
          </div>
          <StatusBadge running={status.running} />
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <StatCard label="Łącznie" value={status.stats?.total ?? 0} color="blue" />
          <StatCard label="Dzisiaj" value={status.stats?.today ?? 0} color="green" />
          <StatCard label="Ta sesja" value={status.stats?.session ?? 0} color="purple" />
        </div>

        <div className="grid grid-cols-5 gap-4">
          {/* Controls + History */}
          <div className="col-span-2 flex flex-col gap-4">
            {/* Controls */}
            <div className="bg-surface-800 border border-surface-600 rounded-xl p-4">
              <h2 className="text-sm font-medium text-gray-300 mb-4">Sterowanie</h2>

              {!status.running && (
                <div className="mb-3">
                  <label className="block text-xs text-gray-500 mb-1.5">Profil</label>
                  <div className="flex gap-2">
                    {['dawid', 'wojtek'].map((p) => (
                      <button
                        key={p}
                        onClick={() => setSelectedProfile(p)}
                        className={`flex-1 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${
                          selectedProfile === p
                            ? 'bg-blue-600 text-white'
                            : 'bg-surface-700 text-gray-400 hover:text-white'
                        }`}
                      >
                        {p.charAt(0).toUpperCase() + p.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {status.running && (
                <div className="mb-3 px-3 py-2 bg-green-500/10 border border-green-500/20 rounded-lg">
                  <div className="text-xs text-gray-500">Aktywny profil</div>
                  <div className="text-sm font-medium text-green-400 capitalize">
                    {status.activeProfile}
                  </div>
                </div>
              )}

              {status.running ? (
                <button
                  onClick={handleStop}
                  disabled={actionLoading}
                  className="w-full bg-red-600/20 hover:bg-red-600/30 border border-red-600/30 text-red-400 font-medium rounded-lg py-2.5 text-sm transition-colors disabled:opacity-50"
                >
                  Zatrzymaj usługę
                </button>
              ) : (
                <button
                  onClick={handleStart}
                  disabled={actionLoading}
                  className="w-full bg-green-600 hover:bg-green-500 text-white font-medium rounded-lg py-2.5 text-sm transition-colors disabled:opacity-50"
                >
                  Uruchom usługę
                </button>
              )}
            </div>

            {/* History */}
            <div className="bg-surface-800 border border-surface-600 rounded-xl p-4 flex-1">
              <h2 className="text-sm font-medium text-gray-300 mb-3">Historia zleceń</h2>
              {history.length === 0 ? (
                <div className="text-sm text-gray-600 text-center py-8">Brak zleceń w tej sesji</div>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {history.map((entry, i) => (
                    <div key={i} className="flex items-start justify-between bg-surface-700 rounded-lg px-3 py-2">
                      <div>
                        <div className="text-sm font-mono text-green-400">{entry.id}</div>
                        <div className="text-xs text-gray-500 capitalize">{entry.profile}</div>
                      </div>
                      <div className="text-xs text-gray-600 text-right">
                        {new Date(entry.ts).toLocaleTimeString('pl-PL')}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Live logs */}
          <div className="col-span-3 bg-surface-800 border border-surface-600 rounded-xl p-4 flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-medium text-gray-300">Logi na żywo</h2>
              <button
                onClick={() => setLogs([])}
                className="text-xs text-gray-600 hover:text-gray-400 transition-colors"
              >
                Wyczyść
              </button>
            </div>
            <div className="flex-1 bg-surface-900 rounded-lg p-3 overflow-y-auto min-h-0 h-[500px]">
              {logs.length === 0 ? (
                <div className="text-gray-600 text-xs">Oczekiwanie na zdarzenia...</div>
              ) : (
                logs.map((log, i) => <LogLine key={i} log={log} />)
              )}
              <div ref={logsEndRef} />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
