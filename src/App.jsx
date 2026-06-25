import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import Login from './components/Login.jsx';
import Dashboard from './components/Dashboard.jsx';
import Settings from './components/Settings.jsx';

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('token'));

  const handleLogin = (t) => {
    localStorage.setItem('token', t);
    setToken(t);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
  };

  if (!token) {
    return (
      <Routes>
        <Route path="*" element={<Login onLogin={handleLogin} />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<Dashboard token={token} onLogout={handleLogout} />} />
      <Route path="/settings" element={<Settings token={token} onLogout={handleLogout} />} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}
