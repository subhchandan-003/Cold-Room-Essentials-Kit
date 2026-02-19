import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { StatusPill, SLAClock, Drawer, LoadingSpinner } from '../components/UIKit';

const ACTION_OPTIONS = [
  { value: 'door_closed',           label: 'Door closed' },
  { value: 'moved_lots',            label: 'Moved lots to alternate zone' },
  { value: 'switched_backup_power', label: 'Switched to backup power' },
  { value: 'called_technician',     label: 'Called technician' },
  { value: 'needs_supervisor',      label: 'Needs supervisor help' },
];

export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('open');
  const [selected, setSelected] = useState(null);
  const [ackAction, setAckAction] = useState('door_closed');
  const [ackNotes, setAckNotes] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    api.get('/alerts', { params: { status: filter === 'all' ? undefined : filter } })
      .then((r) => setAlerts(r.data.data || []))
      .finally(() => setLoading(false));
  }, [filter]);

  async function handleAcknowledge() {
    if (!selected) return;
    await api.post(`/alerts/${selected.alertId}/acknowledge`, { actionType: ackAction, notes: ackNotes });
    setSelected(null);
    setAckNotes('');
    // Refresh
    const { data } = await api.get('/alerts', { params: { status: filter === 'all' ? undefined : filter } });
    setAlerts(data.data || []);
  }

  async function handleResolve() {
    if (!selected) return;
    await api.post(`/alerts/${selected.alertId}/resolve`, { notes: ackNotes });
    setSelected(null);
    const { data } = await api.get('/alerts', { params: { status: filter === 'all' ? undefined : filter } });
    setAlerts(data.data || []);
  }

  if (loading) return <LoadingSpinner />;

  return (
    <>
      <div className="page-header">
        <h1>Alerts Inbox</h1>
        <p>Cold-room alerts sorted by severity and time</p>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-4">
        {['open', 'acknowledged', 'resolved', 'all'].map((f) => (
          <button key={f} className={`btn ${filter === f ? 'btn-primary' : 'btn-outline'}`} onClick={() => setFilter(f)}>
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Alert list */}
      <div className="alert-list">
        {alerts.length === 0 && <p className="text-dim text-sm">No alerts found.</p>}
        {alerts.map((a) => (
          <div className="alert-row" key={a.alertId} onClick={() => setSelected(a)}>
            <StatusPill status={a.severity} />
            <span className="alert-type">{formatType(a.type)}</span>
            <span className="text-dim text-sm">{a.zoneId}</span>
            <span className="text-dim text-sm" style={{ flex: 0 }}>{a.status}</span>
            <SLAClock deadline={a.slaDeadline} />
            <button className="btn btn-outline" style={{ fontSize: 12 }} onClick={(e) => { e.stopPropagation(); navigate(`/evidence/${a.alertId}`); }}>
              Evidence
            </button>
          </div>
        ))}
      </div>

      {/* Alert detail drawer */}
      <Drawer open={!!selected} onClose={() => setSelected(null)} title={selected ? formatType(selected.type) : ''}>
        {selected && (
          <>
            <div className="flex gap-3 items-center mb-4">
              <StatusPill status={selected.severity} />
              <span className="text-dim text-sm">Zone: {selected.zoneId}</span>
              <span className="text-dim text-sm">Status: {selected.status}</span>
            </div>

            <div className="card" style={{ marginBottom: 16 }}>
              <p><strong>Alert ID:</strong> {selected.alertId}</p>
              <p><strong>Threshold:</strong> {JSON.stringify(selected.threshold)}</p>
              <p><strong>Current value:</strong> {JSON.stringify(selected.currentValue)}</p>
              <p><strong>Window:</strong> {selected.window} min</p>
              <p><strong>Created:</strong> {new Date(selected.createdAt).toLocaleString()}</p>
              <p><strong>SLA deadline:</strong> {selected.slaDeadline ? new Date(selected.slaDeadline).toLocaleString() : '—'}</p>
            </div>

            {selected.status === 'open' && (
              <div>
                <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>Acknowledge Alert</h3>
                <div className="field-group">
                  <label>Action taken</label>
                  <select value={ackAction} onChange={(e) => setAckAction(e.target.value)}>
                    {ACTION_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
                <div className="field-group">
                  <label>Notes</label>
                  <textarea rows={3} value={ackNotes} onChange={(e) => setAckNotes(e.target.value)} />
                </div>
                <button className="btn btn-primary" onClick={handleAcknowledge}>Acknowledge</button>
              </div>
            )}

            {selected.status === 'acknowledged' && (
              <div>
                <div className="field-group">
                  <label>Resolution notes</label>
                  <textarea rows={3} value={ackNotes} onChange={(e) => setAckNotes(e.target.value)} />
                </div>
                <button className="btn btn-success" onClick={handleResolve}>Mark Resolved</button>
              </div>
            )}
          </>
        )}
      </Drawer>
    </>
  );
}

function formatType(t) {
  return (t || '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
