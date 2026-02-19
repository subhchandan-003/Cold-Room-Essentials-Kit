import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import api from '../services/api';
import { getSocket, joinHub } from '../services/socket';
import { StatusPill, CapacityBar, Drawer, LoadingSpinner } from '../components/UIKit';

export default function ColdRoom() {
  const { hubId: paramHubId } = useParams();
  const [hubs, setHubs] = useState([]);
  const [selectedHub, setSelectedHub] = useState(paramHubId || '');
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [drawerZone, setDrawerZone] = useState(null);
  const [readings, setReadings] = useState([]);

  /* Load hubs */
  useEffect(() => {
    api.get('/hubs').then((r) => {
      setHubs(r.data.data || []);
      if (!selectedHub && r.data.data.length) setSelectedHub(r.data.data[0].hubId);
    }).finally(() => setLoading(false));
  }, []); // eslint-disable-line

  /* Load zones when hub changes */
  const loadZones = useCallback(async () => {
    if (!selectedHub) return;
    const { data } = await api.get('/zones', { params: { hubId: selectedHub } });
    setZones(data.data || []);
  }, [selectedHub]);

  useEffect(() => { loadZones(); }, [loadZones]);

  /* WebSocket live updates */
  useEffect(() => {
    if (!selectedHub) return;
    joinHub(selectedHub);
    const socket = getSocket();
    const handler = (z) => {
      setZones((prev) => prev.map((p) => (p.zoneId === z.zoneId ? { ...p, ...z } : p)));
    };
    socket.on('zone:update', handler);
    return () => socket.off('zone:update', handler);
  }, [selectedHub]);

  /* Load readings for drawer */
  useEffect(() => {
    if (!drawerZone) return;
    const from = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    api.get(`/zones/${drawerZone.zoneId}/readings`, { params: { metric: 'temperature', from } })
      .then((r) => setReadings(r.data.data || []));
  }, [drawerZone]);

  if (loading) return <LoadingSpinner />;

  const atRiskCount = zones.filter((z) => z.healthStatus !== 'normal').length;

  return (
    <>
      <div className="page-header">
        <h1>Cold Room Overview</h1>
        <p>Live zone status and temperature trends</p>
      </div>

      {/* Hub selector */}
      <div className="flex items-center gap-3 mb-4">
        <select
          value={selectedHub}
          onChange={(e) => setSelectedHub(e.target.value)}
          style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid var(--color-border)', fontSize: 14 }}
        >
          {hubs.map((h) => <option key={h.hubId} value={h.hubId}>{h.name || h.hubId}</option>)}
        </select>
        <span className="text-dim text-sm">{zones.length} zones</span>
        {atRiskCount > 0 && <StatusPill status="critical" />}
        {atRiskCount > 0 && <span className="text-sm" style={{ color: 'var(--color-critical)' }}>{atRiskCount} at-risk</span>}
      </div>

      {/* Zone grid */}
      <div className="zone-grid">
        {zones.map((z) => (
          <div className="card zone-tile" key={z.zoneId} onClick={() => setDrawerZone(z)} style={{ cursor: 'pointer' }}>
            <div className="flex justify-between items-center">
              <span style={{ fontWeight: 600, fontSize: 14 }}>{z.name}</span>
              <StatusPill status={z.healthStatus || 'normal'} />
            </div>

            <div className="metric-row">
              <div className="metric-item">
                <span className="big-number">{z.currentTemp != null ? z.currentTemp.toFixed(1) : '—'}</span>
                <span className="metric-label">Temp °C</span>
              </div>
              <div className="metric-item">
                <span className="big-number" style={{ fontSize: 28 }}>{z.currentHumidity != null ? z.currentHumidity.toFixed(0) : '—'}</span>
                <span className="metric-label">Humidity %</span>
              </div>
              <div className="metric-item" style={{ textAlign: 'center' }}>
                <span style={{ fontSize: 24 }}>{z.doorOpen ? '🚪' : '✅'}</span>
                <span className="metric-label">{z.doorOpen ? 'Open' : 'Closed'}</span>
              </div>
              <div className="metric-item" style={{ textAlign: 'center' }}>
                <span style={{ fontSize: 24 }}>{z.powerOn ? '⚡' : '🔌'}</span>
                <span className="metric-label">{z.powerOn ? 'Power On' : 'Power Off'}</span>
              </div>
            </div>

            <CapacityBar used={z.usedCapacity || 0} total={z.capacity || 100} />
            <div className="text-dim text-sm mt-2">
              Capacity: {z.usedCapacity || 0} / {z.capacity || 0} crates
            </div>
          </div>
        ))}
      </div>

      {zones.length === 0 && (
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <p className="text-dim">No zones configured for this hub. Commission a Hub Kit to get started.</p>
        </div>
      )}

      {/* Zone detail drawer */}
      <Drawer open={!!drawerZone} onClose={() => setDrawerZone(null)} title={drawerZone?.name}>
        {drawerZone && (
          <>
            <div className="flex gap-4 mb-4">
              <StatusPill status={drawerZone.healthStatus || 'normal'} />
              <span className="text-dim text-sm">Target: {drawerZone.targetTempMin}–{drawerZone.targetTempMax}°C</span>
            </div>

            {/* 24-hour temperature chart */}
            <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>Temperature — 24h</h3>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={readings.map((r) => ({ t: new Date(r.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), temp: r.value }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="t" tick={{ fontSize: 11 }} />
                <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11 }} />
                <Tooltip />
                <ReferenceLine y={drawerZone.targetTempMax} stroke="var(--color-critical)" strokeDasharray="4 4" label="Max" />
                <ReferenceLine y={drawerZone.targetTempMin} stroke="var(--color-primary)" strokeDasharray="4 4" label="Min" />
                <Line type="monotone" dataKey="temp" stroke="var(--color-primary)" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>

            <div className="mt-4">
              <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>Quick Actions</h3>
              <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
                <button className="btn btn-outline">Move lots</button>
                <button className="btn btn-outline">Call supervisor</button>
                <button className="btn btn-outline">View alerts</button>
              </div>
            </div>
          </>
        )}
      </Drawer>
    </>
  );
}
