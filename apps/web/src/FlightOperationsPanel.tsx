import { useCallback, useEffect, useState, type FormEvent } from 'react';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000/api/v1';
type Envelope<T> = { success: true; data: T } | { success: false; error: { message: string } };
type FlightSummary = {
  flightNumber: string;
  scheduledDepartureAt: string;
  scheduledArrivalAt: string;
  airlineId?: { name?: string; iataCode?: string };
  originAirportId?: { name?: string; iataCode?: string };
  destinationAirportId?: { name?: string; iataCode?: string };
};
type Operation = {
  _id: string;
  flightId: FlightSummary | null;
  operationalStatus: string;
  statusSource: string;
  terminal?: string;
  gate?: string;
  delayReason?: string;
  cancellationReason?: string;
  updatedAt: string;
};
type OperationList = { items: Operation[]; pagination: { total: number; page: number; limit: number; totalPages: number } };
const statuses = ['scheduled', 'boarding', 'departed', 'in_air', 'landed', 'delayed', 'cancelled'];

async function apiRequest<T>(path: string, token: string, organizationId: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    ...init,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, 'X-Organization-Id': organizationId, ...init.headers },
  });
  const payload = await response.json() as Envelope<T>;
  if (!response.ok || !payload.success) throw new Error(payload.success ? 'Request failed.' : payload.error.message);
  return payload.data;
}

export function FlightOperationsPanel({ accessToken, organizationId }: { accessToken: string; organizationId: string }) {
  const [items, setItems] = useState<Operation[]>([]);
  const [flightId, setFlightId] = useState('');
  const [nextStatuses, setNextStatuses] = useState<Record<string, string>>({});
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    const result = await apiRequest<OperationList>('/operations/flights?limit=50', accessToken, organizationId);
    setItems(result.items);
  }, [accessToken, organizationId]);

  useEffect(() => {
    let active = true;
    apiRequest<OperationList>('/operations/flights?limit=50', accessToken, organizationId)
      .then(result => { if (active) setItems(result.items); })
      .catch(reason => { if (active) setError(reason instanceof Error ? reason.message : 'Could not load flight operations.'); });
    return () => { active = false; };
  }, [accessToken, organizationId]);

  async function addFlight(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      await apiRequest('/operations/flights', accessToken, organizationId, { method: 'POST', body: JSON.stringify({ flightId }) });
      setFlightId('');
      await load();
      setNotice('Flight added to this organization\'s operations board.');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not add the flight.'); }
    finally { setBusy(false); }
  }

  async function updateStatus(operation: Operation) {
    const nextStatus = nextStatuses[operation._id] ?? operation.operationalStatus;
    const reason = reasons[operation._id] ?? '';
    setBusy(true); setError(''); setNotice('');
    try {
      await apiRequest(`/operations/flights/${operation._id}/status`, accessToken, organizationId, {
        method: 'PATCH', body: JSON.stringify({ nextStatus, ...(reason ? { reason } : {}) }),
      });
      await load();
      setNotice(`${operation.flightId?.flightNumber ?? 'Flight'} status updated.`);
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Could not update the flight status.'); }
    finally { setBusy(false); }
  }

  return <section className="operations-panel">
    <div className="operations-heading">
      <div><span className="eyebrow">TENANT OPERATIONS</span><h2>Flight operations control</h2><p>Organization-scoped operational status, gate details, and disruption history.</p></div>
      <span className="secure-mark">MEMBERSHIP VERIFIED</span>
    </div>
    {error && <p className="feedback error">{error}</p>}
    {notice && <p className="feedback success">{notice}</p>}
    <form className="operation-add" onSubmit={addFlight}>
      <label>Shared flight record ID<input value={flightId} onChange={event => setFlightId(event.target.value)} placeholder="Paste a 24-character flight ID" minLength={24} maxLength={24} required /></label>
      <button className="primary-action" type="submit" disabled={busy}>Add to operations</button>
    </form>
    <div className="operation-list-heading"><span>ACTIVE ORGANIZATION FLIGHTS</span><small>{items.length} records loaded</small></div>
    {items.length === 0 ? <p className="operations-empty">No flight operations have been created for this organization yet.</p> : <div className="operation-list">
      {items.map(operation => <article className="operation-row" key={operation._id}>
        <div className="operation-route">
          <strong>{operation.flightId?.flightNumber ?? 'Flight reference unavailable'}</strong>
          <span>{operation.flightId?.originAirportId?.iataCode ?? '---'} → {operation.flightId?.destinationAirportId?.iataCode ?? '---'}</span>
          <small>{operation.flightId?.airlineId?.name ?? 'Airline'} · {operation.gate ? `Gate ${operation.gate}` : 'Gate not assigned'}{operation.terminal ? ` · Terminal ${operation.terminal}` : ''}</small>
        </div>
        <div className="operation-controls">
          <span className={`operation-status status-${operation.operationalStatus}`}>{operation.operationalStatus.replace('_', ' ')}</span>
          <select aria-label={`Next status for ${operation.flightId?.flightNumber ?? 'flight'}`} value={nextStatuses[operation._id] ?? operation.operationalStatus} onChange={event => setNextStatuses(current => ({ ...current, [operation._id]: event.target.value }))}>
            {statuses.map(status => <option key={status} value={status}>{status.replace('_', ' ')}</option>)}
          </select>
          <input aria-label="Disruption reason" value={reasons[operation._id] ?? ''} onChange={event => setReasons(current => ({ ...current, [operation._id]: event.target.value }))} placeholder="Reason if delayed/cancelled" maxLength={500} />
          <button className="secondary-action" type="button" disabled={busy || (nextStatuses[operation._id] ?? operation.operationalStatus) === operation.operationalStatus} onClick={() => updateStatus(operation)}>Apply status</button>
        </div>
      </article>)}
    </div>}
    <p className="session-note">Status changes are checked against the operational transition rules and recorded with an actor, timestamp, reason, and audit event. Global schedule records are not modified.</p>
  </section>;
}
