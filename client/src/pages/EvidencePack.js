import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import api from '../services/api';
import { StatusPill, LoadingSpinner } from '../components/UIKit';

export default function EvidencePack() {
  const { alertId } = useParams();
  const navigate = useNavigate();
  const [pack, setPack] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/evidence/${alertId}`)
      .then((r) => setPack(r.data.data))
      .catch(() => setPack(null))
      .finally(() => setLoading(false));
  }, [alertId]);

  if (loading) return <LoadingSpinner />;
  if (!pack) return <p className="text-dim" style={{ padding: 40 }}>Evidence pack not found.</p>;

  const { alert, temperatureGraph, doorEvents, powerEvents, operatorActions, impactedLotIds } = pack;

  return (
    <>
      <div className="page-header">
        <div className="flex items-center gap-3">
          <button className="btn btn-outline" onClick={() => navigate(-1)}>← Back</button>
          <h1>Evidence Pack</h1>
        </div>
        <p>Alert: {alert.alertId} — {formatType(alert.type)} in zone {alert.zoneId}</p>
      </div>

      {/* Alert summary */}
      <div className="card mb-4">
        <div className="card-header">
          <span className="card-title">Alert Summary</span>
          <StatusPill status={alert.severity} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, fontSize: 14 }}>
          <div><span className="text-dim">Type:</span> {formatType(alert.type)}</div>
          <div><span className="text-dim">Zone:</span> {alert.zoneId}</div>
          <div><span className="text-dim">Status:</span> {alert.status}</div>
          <div><span className="text-dim">Threshold:</span> {JSON.stringify(alert.threshold)}</div>
          <div><span className="text-dim">Current value:</span> {JSON.stringify(alert.currentValue)}</div>
          <div><span className="text-dim">Created:</span> {new Date(alert.createdAt).toLocaleString()}</div>
          {alert.resolvedAt && <div><span className="text-dim">Resolved:</span> {new Date(alert.resolvedAt).toLocaleString()}</div>}
        </div>
      </div>

      {/* Temperature graph */}
      <div className="card mb-4">
        <div className="card-header">
          <span className="card-title">Zone Temperature</span>
          <span className="text-dim text-sm">{new Date(pack.window.from).toLocaleString()} — {new Date(pack.window.to).toLocaleString()}</span>
        </div>
        {temperatureGraph.length > 0 ? (
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={temperatureGraph.map((p) => ({ t: new Date(p.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), temp: p.v }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="t" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              {alert.threshold && typeof alert.threshold === 'number' && (
                <ReferenceLine y={alert.threshold} stroke="var(--color-critical)" strokeDasharray="4 4" label="Threshold" />
              )}
              <Line type="monotone" dataKey="temp" stroke="var(--color-primary)" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <p className="text-dim text-sm">No temperature readings in this window.</p>
        )}
      </div>

      {/* Door & Power events */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div className="card">
          <div className="card-header"><span className="card-title">Door Events</span></div>
          {doorEvents.length === 0 ? <p className="text-dim text-sm">None</p> : (
            <table className="data-table">
              <thead><tr><th>Time</th><th>State</th></tr></thead>
              <tbody>
                {doorEvents.map((e, i) => (
                  <tr key={i}>
                    <td className="text-sm">{new Date(e.t).toLocaleTimeString()}</td>
                    <td>{e.v ? '🚪 Opened' : '✅ Closed'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card">
          <div className="card-header"><span className="card-title">Power Events</span></div>
          {powerEvents.length === 0 ? <p className="text-dim text-sm">None</p> : (
            <table className="data-table">
              <thead><tr><th>Time</th><th>State</th></tr></thead>
              <tbody>
                {powerEvents.map((e, i) => (
                  <tr key={i}>
                    <td className="text-sm">{new Date(e.t).toLocaleTimeString()}</td>
                    <td>{e.v ? '⚡ On' : '🔌 Off'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Operator actions */}
      <div className="card mt-4">
        <div className="card-header"><span className="card-title">Operator Actions</span></div>
        {operatorActions.length === 0 ? <p className="text-dim text-sm">No actions recorded.</p> : (
          <table className="data-table">
            <thead><tr><th>Time</th><th>Action</th><th>Notes</th><th>Actor</th></tr></thead>
            <tbody>
              {operatorActions.map((a, i) => (
                <tr key={i}>
                  <td className="text-sm">{new Date(a.timestamp).toLocaleString()}</td>
                  <td>{formatType(a.actionType)}</td>
                  <td className="text-dim text-sm">{a.notes || '—'}</td>
                  <td className="text-dim text-sm">{a.actorName || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Impacted lots */}
      <div className="card mt-4">
        <div className="card-header"><span className="card-title">Impacted Lots</span></div>
        {impactedLotIds.length === 0
          ? <p className="text-dim text-sm">No lots linked to this alert. Link lots via HubOps Suite.</p>
          : <p>{impactedLotIds.join(', ')}</p>
        }
      </div>
    </>
  );
}

function formatType(t) {
  return (t || '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
