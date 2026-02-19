import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { StatusPill, SLAClock, Drawer, LoadingSpinner } from '../components/UIKit';

export default function Exceptions() {
  const [exceptions, setExceptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    api.get('/exceptions').then((r) => setExceptions(r.data.data || [])).finally(() => setLoading(false));
  }, []);

  async function handleResolve(exceptionId) {
    await api.post(`/exceptions/${exceptionId}/resolve`);
    setSelected(null);
    const { data } = await api.get('/exceptions');
    setExceptions(data.data || []);
  }

  if (loading) return <LoadingSpinner />;

  return (
    <>
      <div className="page-header">
        <h1>Exception Tickets</h1>
        <p>Cold-chain exception tickets with evidence linkage</p>
      </div>

      <div className="card">
        {exceptions.length === 0 ? (
          <p className="text-dim text-sm">No exception tickets.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Exception ID</th>
                <th>Hub</th>
                <th>Zone</th>
                <th>Status</th>
                <th>SLA</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {exceptions.map((ex) => (
                <tr key={ex.exceptionId} style={{ cursor: 'pointer' }} onClick={() => setSelected(ex)}>
                  <td style={{ fontWeight: 500, fontFamily: 'monospace', fontSize: 13 }}>{ex.exceptionId}</td>
                  <td>{ex.hubId}</td>
                  <td className="text-dim">{ex.relatedZoneId}</td>
                  <td><StatusPill status={ex.status === 'open' ? 'critical' : ex.status === 'resolved' ? 'normal' : 'watch'} /></td>
                  <td><SLAClock deadline={ex.slaDeadline} /></td>
                  <td className="text-dim text-sm">{new Date(ex.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Detail drawer */}
      <Drawer open={!!selected} onClose={() => setSelected(null)} title={selected?.exceptionId}>
        {selected && (
          <>
            <div className="flex gap-3 items-center mb-4">
              <StatusPill status={selected.status === 'open' ? 'critical' : 'normal'} />
              <span className="text-dim text-sm">Alert: {selected.relatedAlertId}</span>
            </div>
            <p><strong>Description:</strong> {selected.description}</p>
            <p className="mt-2"><strong>Impacted Lots:</strong> {selected.impactedLotIds?.length > 0 ? selected.impactedLotIds.join(', ') : 'None linked yet'}</p>

            {selected.evidenceRef && (
              <div className="mt-4">
                <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>Evidence Summary</h3>
                <p className="text-sm text-dim">Door events: {selected.evidenceRef.doorEvents?.length || 0}</p>
                <p className="text-sm text-dim">Power events: {selected.evidenceRef.powerEvents?.length || 0}</p>
                <p className="text-sm text-dim">Operator actions: {selected.evidenceRef.operatorActions?.length || 0}</p>
              </div>
            )}

            {selected.status === 'open' && (
              <button className="btn btn-success mt-4" onClick={() => handleResolve(selected.exceptionId)}>
                Resolve Exception
              </button>
            )}
          </>
        )}
      </Drawer>
    </>
  );
}
