import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  { label: 'Admin',      email: 'admin@coldroom.dev',      password: 'password123', icon: '🛡️', desc: 'Full access — manage hubs, devices, thresholds' },
  { label: 'Operator',   email: 'operator@coldroom.dev',   password: 'password123', icon: '👷', desc: 'Hub operator — acknowledge alerts, move lots' },
  { label: 'Supervisor', email: 'supervisor@coldroom.dev',  password: 'password123', icon: '📋', desc: 'Hub supervisor — escalation contact, exceptions' },
];

export default function Login() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'operator' });
  const [error, setError] = useState('');
  const [loggingIn, setLoggingIn] = useState('');

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      if (isRegister) {
        await register(form);
      } else {
        await login(form.email, form.password);
      }
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
      setLoggingIn('');
    }
  }

  async function handleDemoLogin(account) {
    setError('');
    setLoggingIn(account.email);
    setForm({ ...form, email: account.email, password: account.password });
    try {
      await login(account.email, account.password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
      setLoggingIn('');
    }
  }

  return (
    <div className="login-wrapper">
      <div className="card login-card" style={{ width: 420 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>❄️ Cold Room Kit</h2>
        <p className="text-dim" style={{ marginBottom: 20 }}>
          {isRegister ? 'Create an account' : 'Sign in to your account'}
        </p>

        {/* ── Demo quick-login ────────────────────────────────── */}
        {!isRegister && (
          <div style={{ marginBottom: 20 }}>
            <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-text-dim)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>
              Quick demo login
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {DEMO_ACCOUNTS.map((a) => (
                <button
                  key={a.email}
                  onClick={() => handleDemoLogin(a)}
                  disabled={!!loggingIn}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '10px 14px', borderRadius: 10,
                    border: '1px solid var(--color-border)', background: 'var(--color-bg)',
                    cursor: loggingIn ? 'wait' : 'pointer', textAlign: 'left',
                    transition: 'all 0.15s', opacity: loggingIn && loggingIn !== a.email ? 0.5 : 1,
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--color-primary)'; e.currentTarget.style.background = 'var(--color-primary-light)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--color-border)'; e.currentTarget.style.background = 'var(--color-bg)'; }}
                >
                  <span style={{ fontSize: 22, lineHeight: 1 }}>{a.icon}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--color-text)' }}>
                      {loggingIn === a.email ? 'Signing in…' : a.label}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--color-text-dim)' }}>{a.desc}</div>
                  </div>
                  <span style={{ fontSize: 16, color: 'var(--color-text-dim)' }}>→</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── Divider ─────────────────────────────────────────── */}
        {!isRegister && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '4px 0 18px' }}>
            <div style={{ flex: 1, height: 1, background: 'var(--color-border)' }} />
            <span style={{ fontSize: 12, color: 'var(--color-text-dim)' }}>or sign in manually</span>
            <div style={{ flex: 1, height: 1, background: 'var(--color-border)' }} />
          </div>
        )}

        {error && <div style={{ background: 'var(--color-critical-light)', padding: '8px 12px', borderRadius: 8, marginBottom: 16, fontSize: 13, color: '#991B1B' }}>{error}</div>}
        <form onSubmit={handleSubmit}>
          {isRegister && (
            <div className="field-group">
              <label>Name</label>
              <input value={form.name} onChange={set('name')} required />
            </div>
          )}
          <div className="field-group">
            <label>Email</label>
            <input type="email" value={form.email} onChange={set('email')} required />
          </div>
          <div className="field-group">
            <label>Password</label>
            <input type="password" value={form.password} onChange={set('password')} required />
          </div>
          {isRegister && (
            <div className="field-group">
              <label>Role</label>
              <select value={form.role} onChange={set('role')}>
                <option value="operator">Operator</option>
                <option value="supervisor">Supervisor</option>
                <option value="technician">Technician</option>
                <option value="regional_ops">Regional Ops</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          )}
          <button className="btn btn-primary" type="submit" style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>
            {isRegister ? 'Create account' : 'Sign in'}
          </button>
        </form>
        <p style={{ textAlign: 'center', marginTop: 16, fontSize: 13 }}>
          <span className="text-dim">{isRegister ? 'Already have an account?' : "Don't have an account?"} </span>
          <button onClick={() => setIsRegister(!isRegister)} style={{ background: 'none', border: 'none', color: 'var(--color-primary)', cursor: 'pointer', fontWeight: 600, fontSize: 13 }}>
            {isRegister ? 'Sign in' : 'Register'}
          </button>
        </p>
      </div>
    </div>
  );
}
