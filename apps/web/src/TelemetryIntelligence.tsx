import { useState } from 'react';

type Signal = { code: string; severity: 'warning' | 'info'; from: string; to: string; message: string };
type Insight = {
  operationId: string; operationStatus: string;
  points: Array<{ observedAt: string; latitude: number; longitude: number; classification: string; sourceName?: string; groundSpeedKnots?: number; altitudeFeet?: number; }>;
  signals: Signal[];
  summary: { observations: number; signalCount: number; warningCount: number; infoCount: number; sourceClassifications: string[] };
  provenance: { source: string; liveProviderConnected: boolean; note: string };
  limit: number;
};
type Props = { token: string; organizationId: string };
type Envelope<T> = { success: true; data: T } | { success: false; error: { message: string } };

export function TelemetryIntelligence({ token, organizationId }: Props) {
  const [operationId, setOperationId] = useState('');
  const [data, setData] = useState<Insight | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function load() {
    if (!operationId.trim()) { setError('Enter a flight operation ID to inspect its stored track.'); return; }
    setBusy(true); setError('');
    try {
      const response = await fetch((import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000/api/v1') + '/flight-telemetry/' + encodeURIComponent(operationId.trim()) + '/insights', {
        headers: { Authorization: 'Bearer ' + token, 'X-Organization-Id': organizationId },
      });
      const payload = await response.json() as Envelope<Insight>;
      if (!response.ok || !payload.success) throw new Error(payload.success ? 'Could not load telemetry insights.' : payload.error.message);
      setData(payload.data);
    } catch (reason) {
      setData(null); setError(reason instanceof Error ? reason.message : 'Could not load telemetry insights.');
    } finally { setBusy(false); }
  }
  return <section className="telemetry-intelligence">
    <div className="control-center-heading">
      <div><span className="eyebrow">MILESTONE 16 · DATA QUALITY</span><h3>Flight track replay & insights</h3></div>
      <span className="secure-mark">RULE-BASED REVIEW</span>
    </div>
    <p className="session-note">Inspect up to 1,000 stored observations for one tenant flight operation. Signals are explainable data-quality heuristics, not safety alerts.</p>
    <div className="telemetry-lookup">
      <label>Flight operation ID<input value={operationId} onChange={event => setOperationId(event.target.value)} placeholder="Paste a flight operation ID" /></label>
      <button type="button" className="secondary-action" onClick={() => void load()} disabled={busy}>{busy ? 'Analyzing…' : 'Analyze track'}</button>
    </div>
    {error && <p className="feedback error">{error}</p>}
    {data && <>
      <div className="metric-grid telemetry-metrics">
        <div className="metric"><span>OBSERVATIONS</span><strong>{data.summary.observations}</strong><small>Chronological records</small></div>
        <div className="metric"><span>QUALITY SIGNALS</span><strong>{data.summary.signalCount}</strong><small>{data.summary.warningCount} warnings · {data.summary.infoCount} info</small></div>
        <div className="metric"><span>OPERATION STATUS</span><strong className="telemetry-status">{data.operationStatus.replace('_', ' ')}</strong><small>Tenant-scoped operation</small></div>
        <div className="metric"><span>SOURCE TYPES</span><strong>{data.summary.sourceClassifications.length}</strong><small>{data.summary.sourceClassifications.join(', ') || 'No observations'}</small></div>
      </div>
      <div className="upcoming-panel">
        <div className="member-title">DATA-QUALITY REVIEW <span>{data.signals.length}</span></div>
        {data.signals.length ? data.signals.map((signal,index) => <article className="telemetry-signal" key={signal.code + signal.from + index}>
          <span className={'signal-dot ' + signal.severity} />
          <div><strong>{signal.code.replaceAll('_',' ')}</strong><p>{signal.message}</p><small>{new Date(signal.from).toLocaleString()} → {new Date(signal.to).toLocaleString()}</small></div>
        </article>) : <p className="muted">No configured data-quality heuristics were triggered for these observations.</p>}
      </div>
      <div className="upcoming-panel">
        <div className="member-title">CHRONOLOGICAL TRACK · LATEST 1,000 <span>{data.points.length}</span></div>
        {data.points.slice(-12).reverse().map((point,index) => <div className="track-point" key={point.observedAt + index}>
          <div><strong>{new Date(point.observedAt).toLocaleString()}</strong><small>{point.latitude.toFixed(4)}, {point.longitude.toFixed(4)}</small></div>
          <span>{point.classification}</span>
          <small>{point.groundSpeedKnots === undefined ? 'Speed n/a' : Math.round(point.groundSpeedKnots) + ' kt'} · {point.altitudeFeet === undefined ? 'Altitude n/a' : Math.round(point.altitudeFeet) + ' ft'}</small>
        </div>)}
        {data.points.length > 12 && <p className="session-note">Showing the latest 12 of {data.points.length} returned observations.</p>}
      </div>
      <p className="session-note">{data.provenance.note} · Provider connected: {data.provenance.liveProviderConnected ? 'yes' : 'no'}.</p>
    </>}
  </section>;
}
