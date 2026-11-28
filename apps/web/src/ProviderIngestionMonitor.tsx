import { useCallback, useEffect, useState } from 'react';

type ProviderRun = {
  _id: string;
  providerId: string;
  correlationId: string;
  trigger: 'scheduled' | 'manual' | 'replay';
  status: 'queued' | 'running' | 'succeeded' | 'partial' | 'failed' | 'skipped';
  startedAt: string;
  finishedAt?: string;
  fetchedCount: number;
  insertedCount: number;
  duplicateCount: number;
  rejectedCount: number;
  retryCount: number;
  failureCode?: string;
};
type RunResponse = {
  items: ProviderRun[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
};
type Props = { token: string; organizationId: string };
const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000/api/v1';

export function ProviderIngestionMonitor({ token, organizationId }: Props) {
  const [data, setData] = useState<RunResponse | null>(null);
  const [providerId, setProviderId] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ page: String(page), limit: '10' });
    if (providerId.trim()) params.set('providerId', providerId.trim());
    if (status) params.set('status', status);
    try {
      const response = await fetch(`${API_BASE}/flight-telemetry/provider-runs?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}`, 'X-Organization-Id': organizationId },
        credentials: 'include',
      });
      const payload = await response.json() as { success: boolean; data?: RunResponse; error?: { message?: string } };
      if (!response.ok || !payload.success || !payload.data) throw new Error(payload.error?.message ?? 'Could not load provider ingestion history.');
      setData(payload.data);
    } catch (reason) {
      setData(null);
      setError(reason instanceof Error ? reason.message : 'Could not load provider ingestion history.');
    } finally {
      setLoading(false);
    }
  }, [organizationId, page, providerId, status, token]);

  useEffect(() => { void load(); }, [load]);

  return <section className="provider-monitor">
    <div className="control-center-heading">
      <div><span className="eyebrow">DATA INTEGRATION OBSERVABILITY</span><h3>Provider ingestion monitor</h3></div>
      <button type="button" className="secondary-action" onClick={() => void load()} disabled={loading}>{loading ? 'Refreshing…' : 'Refresh runs'}</button>
    </div>
    <p className="session-note">Tenant-scoped ingestion attempt history. This ledger does not indicate that a live aviation provider is connected.</p>
    <div className="provider-filters">
      <label>Provider ID<input value={providerId} onChange={(event) => { setPage(1); setProviderId(event.target.value); }} placeholder="e.g. provider-alpha" maxLength={120} /></label>
      <label>Status<select value={status} onChange={(event) => { setPage(1); setStatus(event.target.value); }}><option value="">All statuses</option>{['queued', 'running', 'succeeded', 'partial', 'failed', 'skipped'].map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
    </div>
    {error && <p className="feedback error">{error}</p>}
    {loading && !data && <p className="muted">Loading ingestion runs…</p>}
    {data && <>
      <div className="provider-run-summary"><span>{data.pagination.total} recorded runs</span><span>Page {data.pagination.page} of {Math.max(data.pagination.totalPages, 1)}</span></div>
      <div className="provider-run-list">
        {data.items.map((run) => <article className="provider-run" key={run._id}>
          <div className="provider-run-top">
            <div><strong>{run.providerId}</strong><small>{run.trigger} · {new Date(run.startedAt).toLocaleString()}</small></div>
            <span className={'provider-run-status run-' + run.status}>{run.status}</span>
          </div>
          <div className="provider-run-counts">
            <span><b>{run.fetchedCount}</b> fetched</span><span><b>{run.insertedCount}</b> inserted</span><span><b>{run.duplicateCount}</b> duplicates</span><span><b>{run.rejectedCount}</b> rejected</span><span><b>{run.retryCount}</b> retries</span>
          </div>
          {run.failureCode && <p className="provider-failure">Failure code: {run.failureCode}</p>}
          <small className="provider-correlation">Correlation · {run.correlationId}</small>
        </article>)}
        {data.items.length === 0 && <p className="muted">No ingestion attempts match these filters.</p>}
      </div>
      <div className="provider-pagination"><button type="button" className="secondary-action" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1 || loading}>Previous</button><button type="button" className="secondary-action" onClick={() => setPage((current) => Math.min(data.pagination.totalPages, current + 1))} disabled={page >= data.pagination.totalPages || loading}>Next</button></div>
    </>}
  </section>;
}
