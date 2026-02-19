import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { StatusPill, LoadingSpinner } from '../components/UIKit';

export default function Dashboard() {
  const [hubs, setHubs] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    async function load() {
      try {
        const [hubRes, alertRes] = await Promise.all([
          api.get('/hubs'),
          api.get('/alerts', { params: { status: 'open', limit: 10 } }),
        ]);
        setHubs(hubRes.data.data || []);
        setAlerts(alertRes.data.data || []);
      } catch (err) { console.error(err); }
      setLoading(false);
    }
    load();
  }, []);

  if (loading) return <LoadingSpinner />;

  const criticalCount = hubs.filter((h) => h.coldRoomHealth === 'critical').length;
  const watchCount    = hubs.filter((h) => h.coldRoomHealth === 'watch').length;

  return (
    <>
      <div className="page-header">
        <h1>Dashboard</h1>
        <p>Network-wide cold room health overview</p>
      </div>

      {/* Summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
        <SummaryCard label="Total Hubs" value={hubs.length} color="var(--color-primary)" />
        <SummaryCard label="Critical" value={criticalCount} color="var(--color-critical)" />
        <SummaryCard label="Watch" value={watchCount} color="var(--color-warning)" />
        <SummaryCard label="Open Alerts" value={alerts.length} color="var(--color-critical)" />
      </div>

      {/* Hub list */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">Hubs</span>
        </div>
        {hubs.length === 0 ? (
          <p className="text-dim text-sm">No hubs yet. Use the Devices screen or seed script to create hubs.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Hub</th>
                <th>Location</th>
                <th>Zones</th>
                <th>IoT Status</th>
                <th>Cold Room Health</th>
              </tr>
            </thead>
            <tbody>
              {hubs.map((h) => (
                <tr key={h.hubId} style={{ cursor: 'pointer' }} onClick={() => navigate(`/cold-room/${h.hubId}`)}>
                  <td style={{ fontWeight: 600 }}>{h.name || h.hubId}</td>
                  <td className="text-dim">{h.location?.district || h.location?.region || '—'}</td>
                  <td>{h.zoneCount}</td>
                  <td><StatusPill status={h.iotStatus === 'live' ? 'normal' : 'watch'} /></td>
                  <td><StatusPill status={h.coldRoomHealth || 'normal'} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Recent alerts */}
      {alerts.length > 0 && (
        <div className="card" style={{ marginTop: 20 }}>
          <div className="card-header">
            <span className="card-title">Recent Open Alerts</span>
            <button className="btn btn-outline" onClick={() => navigate('/alerts')}>View all</button>
          </div>
          <div className="alert-list">
            {alerts.slice(0, 5).map((a) => (
              <div className="alert-row" key={a.alertId} onClick={() => navigate(`/evidence/${a.alertId}`)}>
                <StatusPill status={a.severity} />
                <span className="alert-type">{formatAlertType(a.type)}</span>
                <span className="text-dim text-sm">{a.zoneId}</span>
                <span className="text-dim text-sm">{timeAgo(a.createdAt)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

function SummaryCard({ label, value, color }) {
  return (
    <div className="card" style={{ textAlign: 'center' }}>
      <div style={{ fontSize: 32, fontWeight: 700, color }}>{value}</div>
      <div className="text-dim text-sm">{label}</div>
    </div>
  );
}

function formatAlertType(type) {
  return type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function timeAgo(ts) {
  const diff = Date.now() - new Date(ts).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ago`;
}
