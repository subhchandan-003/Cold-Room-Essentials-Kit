import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('crk_token');
    const saved = localStorage.getItem('crk_user');
    if (token && saved) {
      setUser(JSON.parse(saved));
    }
    setLoading(false);
  }, []);

  async function login(email, password) {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('crk_token', data.data.token);
    localStorage.setItem('crk_user', JSON.stringify(data.data.user));
    setUser(data.data.user);
    return data.data.user;
  }

  async function register(fields) {
    const { data } = await api.post('/auth/register', fields);
    localStorage.setItem('crk_token', data.data.token);
    localStorage.setItem('crk_user', JSON.stringify(data.data.user));
    setUser(data.data.user);
    return data.data.user;
  }

  function logout() {
    localStorage.removeItem('crk_token');
    localStorage.removeItem('crk_user');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
