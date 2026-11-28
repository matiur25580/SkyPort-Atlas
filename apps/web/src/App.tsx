import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { NotificationCenter } from './NotificationCenter';
import { TelemetryIntelligence } from './TelemetryIntelligence';
import { ProviderIngestionMonitor } from './ProviderIngestionMonitor';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000/api/v1';
type Envelope<T> = { success: true; data: T } | { success: false; error: { message: string } };
type Membership = { organization: { id: string; name: string; slug: string; status: string }; role: string };
type Profile = { user: { id: string; email: string; displayName: string; status: string }; organizations: Membership[] };
type Member = { membershipId: string; user: { id: string; email: string; displayName: string }; role: string; createdAt: string };
type OperationsOverview = {
  asOf: string; windowHours: number;
  metrics: {
    totalOperations: number; activeOperations: number; delayedFlights: number; cancelledFlights: number;
    activeTurnarounds: number; disruptedTurnarounds: number; openTasks: number; blockedTasks: number; urgentTasks: number;
    baggageExceptions: number; activeCrewAssignments: number; activeCrewMembers: number;
    availableResources: number; maintenanceResources: number; activeAllocations: number;
  };
  upcomingFlights: Array<{ operationId: string; flightNumber: string; status: string; departureAt: string | null;
    terminal: string | null; gate: string | null; origin: string; destination: string; dataClassification: string }>;
  provenance: { source: string; liveTelemetry: boolean; note: string };
};
async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, { credentials: 'include', ...init, headers: { 'Content-Type': 'application/json', ...init.headers } });
  const payload = await response.json() as Envelope<T>;
  if (!response.ok || !payload.success) throw new Error(payload.success ? 'Request failed.' : payload.error.message);
  return payload.data;
}

const domains = [
  ['01', 'International airports', 'A connected global airport directory'],
  ['02', 'Flight operations', 'Schedules, movements, and operational status'],
  ['03', 'Passenger services', 'Bookings, check-in, and journey workflows'],
  ['04', 'Aviation intelligence', 'Operational insights with clear data provenance'],
];

export default function App() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [displayName, setDisplayName] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [activeOrganizationId, setActiveOrganizationId] = useState('');
  const [members, setMembers] = useState<Member[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [overview, setOverview] = useState<OperationsOverview | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overviewError, setOverviewError] = useState('');

  const loadProfile = useCallback(async (token: string) => {
    const result = await apiRequest<Profile>('/auth/me', { headers: { Authorization: `Bearer ${token}` } });
    setProfile(result);
    setActiveOrganizationId((current) => current || result.organizations[0]?.organization.id || '');
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest<{ accessToken: string }>('/auth/refresh', { method: 'POST', body: '{}' })
      .then(async (result) => {
        if (!active) return;
        setAccessToken(result.accessToken);
        await loadProfile(result.accessToken);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [loadProfile]);


  const loadOverview = useCallback(async (token: string, organizationId: string) => {
    setOverviewLoading(true); setOverviewError('');
    try {
      const result = await apiRequest<OperationsOverview>('/operations-control/overview?windowHours=24', {
        headers: { Authorization: 'Bearer ' + token, 'X-Organization-Id': organizationId },
      });
      setOverview(result);
    } catch (reason) {
      setOverview(null);
      setOverviewError(reason instanceof Error ? reason.message : 'Could not load the operations overview.');
    } finally { setOverviewLoading(false); }
  }, []);

  useEffect(() => {
    const membership = profile?.organizations.find((item) => item.organization.id === activeOrganizationId);
    if (!accessToken || !activeOrganizationId || membership?.role === 'passenger') {
      setOverview(null); setOverviewError(''); return;
    }
    void loadOverview(accessToken, activeOrganizationId);
  }, [accessToken, activeOrganizationId, loadOverview, profile]);

  useEffect(() => {
    if (!accessToken || !activeOrganizationId) { setMembers([]); return; }
    const membership = profile?.organizations.find((item) => item.organization.id === activeOrganizationId);
    if (membership?.role !== 'org_admin') { setMembers([]); return; }
    let active = true;
    apiRequest<Member[]>(`/organizations/${activeOrganizationId}/members`, { headers: { Authorization: `Bearer ${accessToken}` } })
      .then((result) => { if (active) setMembers(result); })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : 'Could not load organization members.'); });
    return () => { active = false; };
  }, [accessToken, activeOrganizationId, profile]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      const body = mode === 'register' ? { email, password, displayName, organizationName } : { email, password };
      const result = await apiRequest<{ accessToken: string }>(`/auth/${mode === 'register' ? 'register' : 'login'}`, { method: 'POST', body: JSON.stringify(body) });
      setAccessToken(result.accessToken);
      await loadProfile(result.accessToken);
      setPassword('');
      setNotice(mode === 'register' ? 'Your account and organization are ready.' : 'Signed in successfully.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Authentication failed.');
    } finally { setBusy(false); }
  }

  async function logout() {
    if (!accessToken) return;
    setBusy(true); setError('');
    try {
      await apiRequest('/auth/logout', { method: 'POST', headers: { Authorization: `Bearer ${accessToken}` }, body: '{}' });
      setAccessToken(null); setProfile(null); setActiveOrganizationId(''); setMembers([]);
      setNotice('Your session has been signed out.');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Sign out failed.'); }
    finally { setBusy(false); }
  }

  const activeMembership = profile?.organizations.find((item) => item.organization.id === activeOrganizationId);
  return <main className="shell">
    <nav className="nav"><a className="brand" href="/"><span className="brand-mark">S</span><span>SKYPORT <b>ATLAS</b></span></a><span className="environment"><i /> IDENTITY FOUNDATION</span></nav>
    <section className="hero"><div className="eyebrow"><span /> GLOBAL AVIATION OPERATIONS</div>
      <h1>One connected view of<br /><em>international aviation.</em></h1>
      <p className="intro">A unified operations and intelligence platform for major international airports, airlines, flight services, and the people who keep global travel moving.</p>
      <div className="hero-meta"><span><b>100+</b> target airports</span><span><b>3,000+</b> target flight records</span><span><b>Global</b> operational scope</span></div>
    </section>
    <section className="capabilities"><div className="section-heading"><span>PLATFORM DOMAINS</span><small>FOUNDATION RELEASE · 04</small></div>
      <div className="cards">{domains.map(([index, title, detail]) => <article className="card" key={index}><span className="card-index">{index}</span><h2>{title}</h2><p>{detail}</p><span className="card-arrow">↗</span></article>)}</div>
    </section>
    <section className="identity-panel">
      <div className="identity-heading"><div><span className="eyebrow">SECURE WORKSPACE ACCESS</span><h2>{profile ? 'Your organization workspace' : 'Access the operations platform'}</h2></div><span className="secure-mark">JWT · RBAC</span></div>
      {error && <p className="feedback error">{error}</p>}
      {notice && <p className="feedback success">{notice}</p>}
      {!profile ? <form className="auth-form" onSubmit={submit}>
        <div className="mode-switch"><button type="button" className={mode === 'login' ? 'selected' : ''} onClick={() => setMode('login')}>Sign in</button><button type="button" className={mode === 'register' ? 'selected' : ''} onClick={() => setMode('register')}>Create account</button></div>
        {mode === 'register' && <><label>Full name<input value={displayName} onChange={(event) => setDisplayName(event.target.value)} minLength={2} maxLength={120} required /></label><label>Organization name<input value={organizationName} onChange={(event) => setOrganizationName(event.target.value)} minLength={2} maxLength={160} required /></label></>}
        <label>Email address<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
        <label>Password<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode === 'register' ? 12 : 1} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} required />{mode === 'register' && <small>Use at least 12 characters.</small>}</label>
        <button className="primary-action" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in securely' : 'Create organization'}</button>
      </form> : <div className="workspace">
        <div className="profile-line"><div><strong>{profile.user.displayName}</strong><span>{profile.user.email}</span></div><button type="button" className="secondary-action" onClick={logout} disabled={busy}>Sign out</button></div>
        <label>Active organization<select value={activeOrganizationId} onChange={(event) => setActiveOrganizationId(event.target.value)}>{profile.organizations.map((item) => <option key={item.organization.id} value={item.organization.id}>{item.organization.name} · {item.role.replace('_', ' ')}</option>)}</select></label>
        {activeMembership && <div className="org-summary"><span>VERIFIED MEMBERSHIP</span><strong>{activeMembership.organization.name}</strong><small>{activeMembership.organization.slug} · {activeMembership.role.replace('_', ' ')}</small></div>}
        {activeMembership && activeMembership.role !== 'passenger' && accessToken && <NotificationCenter token={accessToken} organizationId={activeOrganizationId} />}
        {activeMembership && activeMembership.role !== 'passenger' && accessToken && <TelemetryIntelligence token={accessToken} organizationId={activeOrganizationId} />}
        {activeMembership && activeMembership.role !== 'passenger' && accessToken && <ProviderIngestionMonitor token={accessToken} organizationId={activeOrganizationId} />}

        {activeMembership?.role !== 'passenger' && <section className="control-center">
          <div className="control-center-heading">
            <div><span className="eyebrow">OPERATIONS SNAPSHOT</span><h3>Operations control center</h3></div>
            <button type="button" className="secondary-action" onClick={() => accessToken && activeOrganizationId && void loadOverview(accessToken, activeOrganizationId)} disabled={overviewLoading || !accessToken}>
              {overviewLoading ? 'Refreshing…' : 'Refresh overview'}
            </button>
          </div>
          {overviewError && <p className="feedback error">{overviewError}</p>}
          {overviewLoading && !overview && <p className="muted">Loading organization operations…</p>}
          {overview && <>
            <div className="metric-grid">
              <div className="metric"><span>ACTIVE FLIGHTS</span><strong>{overview.metrics.activeOperations}</strong><small>{overview.metrics.totalOperations} total records</small></div>
              <div className="metric"><span>DELAYED / CANCELLED</span><strong>{overview.metrics.delayedFlights} / {overview.metrics.cancelledFlights}</strong><small>Persisted flight statuses</small></div>
              <div className="metric"><span>TURNAROUNDS</span><strong>{overview.metrics.activeTurnarounds}</strong><small>{overview.metrics.disruptedTurnarounds} disrupted</small></div>
              <div className="metric"><span>GROUND TASKS</span><strong>{overview.metrics.openTasks}</strong><small>{overview.metrics.blockedTasks} blocked · {overview.metrics.urgentTasks} urgent</small></div>
              <div className="metric"><span>BAGGAGE EXCEPTIONS</span><strong>{overview.metrics.baggageExceptions}</strong><small>Held, delayed, misrouted, or lost</small></div>
              <div className="metric"><span>CREW COVERAGE</span><strong>{overview.metrics.activeCrewAssignments}</strong><small>{overview.metrics.activeCrewMembers} active crew records</small></div>
              <div className="metric"><span>AVAILABLE RESOURCES</span><strong>{overview.metrics.availableResources}</strong><small>{overview.metrics.maintenanceResources} in maintenance</small></div>
              <div className="metric"><span>ACTIVE ALLOCATIONS</span><strong>{overview.metrics.activeAllocations}</strong><small>Planned, confirmed, or active</small></div>
            </div>
            <div className="upcoming-panel">
              <div className="member-title">UPCOMING FLIGHTS · NEXT 24 HOURS <span>{overview.upcomingFlights.length}</span></div>
              {overview.upcomingFlights.length ? overview.upcomingFlights.map((flight) => <div className="flight-row" key={flight.operationId}>
                <div><strong>{flight.flightNumber}</strong><small>{flight.origin} → {flight.destination}</small></div>
                <span className={'flight-status status-' + flight.status}>{flight.status.replace('_', ' ')}</span>
                <div className="flight-time"><strong>{flight.departureAt ? new Date(flight.departureAt).toLocaleString() : 'Time unavailable'}</strong><small>{[flight.terminal && 'Terminal ' + flight.terminal, flight.gate && 'Gate ' + flight.gate].filter(Boolean).join(' · ') || 'No terminal/gate recorded'}</small></div>
              </div>) : <p className="muted">No upcoming flight operations are recorded in this time window.</p>}
            </div>
            <p className="session-note">{overview.provenance.note} Snapshot as of {new Date(overview.asOf).toLocaleString()}.</p>
          </>}
        </section>}

        {activeMembership?.role === 'org_admin' && <div className="member-list"><div className="member-title">ORGANIZATION MEMBERS <span>{members.length}</span></div>{members.map((member) => <div className="member-row" key={member.membershipId}><div><strong>{member.user.displayName}</strong><small>{member.user.email}</small></div><span>{member.role.replace('_', ' ')}</span></div>)}{members.length === 0 && <p className="muted">No active members were returned.</p>}</div>}
        <p className="session-note">Your access token is held in memory. The refresh session is stored in an HttpOnly cookie.</p>
      </div>}
    </section>
    <footer><span>SKYPORT ATLAS <span className="muted">/ GLOBAL INTERNATIONAL AVIATION</span></span><span className="status"><i /> IDENTITY SERVICES ENABLED</span></footer>
  </main>;
}
