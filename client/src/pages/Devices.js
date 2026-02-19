import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { StatusPill, LoadingSpinner } from '../components/UIKit';

export default function Devices() {
  const [hubs, setHubs] = useState([]);
  const [selectedHub, setSelectedHub] = useState('');
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/hubs').then((r) => {
      const h = r.data.data || [];
      setHubs(h);
      if (h.length) setSelectedHub(h[0].hubId);
    }).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedHub) return;
    api.get('/devices', { params: { hubId: selectedHub } })
      .then((r) => setDevices(r.data.data || []));
  }, [selectedHub]);

  if (loading) return <LoadingSpinner />;

  return (
    <>
      <div className="page-header">
        <h1>Devices</h1>
        <p>Sensor registry and health status</p>
      </div>

      <div className="flex items-center gap-3 mb-4">
        <select value={selectedHub} onChange={(e) => setSelectedHub(e.target.value)} style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid var(--color-border)', fontSize: 14 }}>
          {hubs.map((h) => <option key={h.hubId} value={h.hubId}>{h.name || h.hubId}</option>)}
        </select>
        <span className="text-dim text-sm">{devices.length} devices</span>
      </div>

      <div className="card">
        {devices.length === 0 ? (
          <p className="text-dim text-sm">No devices registered for this hub.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Device ID</th>
                <th>Type</th>
                <th>Zone</th>
                <th>Status</th>
                <th>Last Seen</th>
                <th>Firmware</th>
              </tr>
            </thead>
            <tbody>
              {devices.map((d) => (
                <tr key={d.deviceId}>
                  <td style={{ fontWeight: 500, fontFamily: 'monospace', fontSize: 13 }}>{d.deviceId}</td>
                  <td>{typeLabel(d.type)}</td>
                  <td className="text-dim">{d.zoneId || '—'}</td>
                  <td><StatusPill status={d.status === 'active' ? 'normal' : 'warning'} /></td>
                  <td className="text-dim text-sm">{d.lastSeenAt ? timeAgo(d.lastSeenAt) : 'Never'}</td>
                  <td className="text-dim text-sm">{d.firmwareVersion || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

function typeLabel(t) {
  const map = { temperature: '🌡 Temperature', humidity: '💧 Humidity', door: '🚪 Door', power: '⚡ Power', gateway: '📡 Gateway' };
  return map[t] || t;
}

function timeAgo(ts) {
  const diff = Date.now() - new Date(ts).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}
