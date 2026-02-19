import React from 'react';

export function StatusPill({ status }) {
  const cls = status === 'critical' ? 'pill--critical'
    : status === 'watch' || status === 'warning' ? 'pill--watch'
    : status === 'info' ? 'pill--info'
    : 'pill--normal';
  const label = status.charAt(0).toUpperCase() + status.slice(1);
  return <span className={`pill ${cls}`}>{label}</span>;
}

export function SeverityPill({ severity }) {
  return <StatusPill status={severity} />;
}

export function CapacityBar({ used, total }) {
  const pct = total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 0;
  return (
    <div className="capacity-bar">
      <div className="fill" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function SLAClock({ deadline }) {
  if (!deadline) return null;
  const diff = new Date(deadline) - new Date();
  if (diff <= 0) return <span style={{ color: 'var(--color-critical)', fontWeight: 600 }}>Overdue</span>;
  const mins = Math.floor(diff / 60000);
  const secs = Math.floor((diff % 60000) / 1000);
  return <span className="sla-clock">{mins}m {secs}s</span>;
}

export function Drawer({ open, onClose, title, children }) {
  if (!open) return null;
  return (
    <>
      <div className="drawer-overlay" onClick={onClose} />
      <div className="drawer">
        <button className="drawer-close" onClick={onClose}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
        </button>
        {title && <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>{title}</h2>}
        {children}
      </div>
    </>
  );
}

export function LoadingSpinner() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
      <div style={{ width: 32, height: 32, border: '3px solid var(--color-border)', borderTopColor: 'var(--color-primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
