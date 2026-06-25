import React, { useState, useEffect } from 'react';
import Sidebar from './Sidebar.jsx';
import { api } from '../api.js';

function Section({ title, children }) {
  return (
    <div className="bg-surface-800 border border-surface-600 rounded-xl p-5">
      <h2 className="text-sm font-medium text-gray-300 mb-4">{title}</h2>
      {children}
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-xs text-gray-500 mb-1.5">{label}</label>
      {children}
    </div>
  );
}

const inputCls = 'w-full bg-surface-700 border border-surface-600 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500 transition-colors placeholder-gray-600';

export default function Settings({ token, onLogout }) {
  const [settings, setSettings] = useState(null);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.getSettings().then((s) => { if (s) setSettings(s); });
  }, []);

  const update = (path, value) => {
    setSettings((prev) => {
      const next = JSON.parse(JSON.stringify(prev));
      const keys = path.split('.');
      let obj = next;
      for (let i = 0; i < keys.length - 1; i++) obj = obj[keys[i]];
      obj[keys[keys.length - 1]] = value;
      return next;
    });
  };

  const handleSave = async () => {
    setLoading(true);
    setSaved(false);
    await api.saveSettings(settings);
    setSaved(true);
    setLoading(false);
    setTimeout(() => setSaved(false), 3000);
  };

  if (!settings) {
    return (
      <div className="flex min-h-screen">
        <Sidebar onLogout={onLogout} />
        <main className="flex-1 p-6 flex items-center justify-center">
          <div className="text-gray-500 text-sm">Ładowanie ustawień...</div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar onLogout={onLogout} />

      <main className="flex-1 p-6 max-w-2xl">
        <div className="mb-6">
          <h1 className="text-lg font-semibold text-white">Ustawienia</h1>
          <p className="text-sm text-gray-500">Konfiguracja usługi i profili</p>
        </div>

        <div className="space-y-4">
          {/* Profile Dawid */}
          <Section title="Profil — Dawid">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Login">
                <input
                  type="text"
                  value={settings.profiles.dawid.login}
                  onChange={(e) => update('profiles.dawid.login', e.target.value)}
                  className={inputCls}
                  placeholder="login"
                />
              </Field>
              <Field label="Hasło">
                <input
                  type="password"
                  value={settings.profiles.dawid.password}
                  onChange={(e) => update('profiles.dawid.password', e.target.value)}
                  className={inputCls}
                  placeholder="••••••••"
                />
              </Field>
            </div>
          </Section>

          {/* Profile Wojtek */}
          <Section title="Profil — Wojtek">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Login">
                <input
                  type="text"
                  value={settings.profiles.wojtek.login}
                  onChange={(e) => update('profiles.wojtek.login', e.target.value)}
                  className={inputCls}
                  placeholder="login"
                />
              </Field>
              <Field label="Hasło">
                <input
                  type="password"
                  value={settings.profiles.wojtek.password}
                  onChange={(e) => update('profiles.wojtek.password', e.target.value)}
                  className={inputCls}
                  placeholder="••••••••"
                />
              </Field>
            </div>
          </Section>

          {/* General */}
          <Section title="Ogólne">
            <div className="space-y-3">
              <Field label="Interwał odświeżania (sekundy)">
                <input
                  type="number"
                  min={3}
                  max={120}
                  value={settings.refreshInterval}
                  onChange={(e) => update('refreshInterval', Number(e.target.value))}
                  className={inputCls}
                />
              </Field>
              <Field label="Docelowa kolejka">
                <input
                  type="text"
                  value={settings.targetQueue}
                  onChange={(e) => update('targetQueue', e.target.value)}
                  className={inputCls}
                  placeholder="Nazwa kolejki"
                />
              </Field>
              <Field label="Słowa kluczowe (oddziel przecinkiem)">
                <input
                  type="text"
                  value={settings.keywords.join(', ')}
                  onChange={(e) =>
                    update('keywords', e.target.value.split(',').map((k) => k.trim()).filter(Boolean))
                  }
                  className={inputCls}
                  placeholder="gwarancja, ..."
                />
              </Field>
            </div>
          </Section>

          <div className="flex items-center justify-end gap-3 pt-1">
            {saved && (
              <span className="text-sm text-green-400">Zapisano pomyślnie</span>
            )}
            <button
              onClick={handleSave}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-medium rounded-lg px-5 py-2.5 text-sm transition-colors"
            >
              {loading ? 'Zapisywanie...' : 'Zapisz ustawienia'}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
