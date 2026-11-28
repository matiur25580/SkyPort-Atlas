import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { FlightOperationsPanel } from './FlightOperationsPanel.js';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000/api/v1';
type Envelope<T> = { success: true; data: T } | { success: false; error: { message: string } };
type Membership = { organization: { id: string; name: string; slug: string; status: string }; role: string };
type Profile = { user: { id: string; email: string; displayName: string; status: string }; organizations: Membership[] };
type Member = { membershipId: string; user: { id: string; email: string; displayName: string }; role: string; createdAt: string };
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
        {activeMembership?.role === 'org_admin' && <div className="member-list"><div className="member-title">ORGANIZATION MEMBERS <span>{members.length}</span></div>{members.map((member) => <div className="member-row" key={member.membershipId}><div><strong>{member.user.displayName}</strong><small>{member.user.email}</small></div><span>{member.role.replace('_', ' ')}</span></div>)}{members.length === 0 && <p className="muted">No active members were returned.</p>}</div>}
        <p className="session-note">Your access token is held in memory. The refresh session is stored in an HttpOnly cookie.</p>
      </div>}
    </section>
    {profile && accessToken && activeOrganizationId && <FlightOperationsPanel accessToken={accessToken} organizationId={activeOrganizationId} />}
    <footer><span>SKYPORT ATLAS <span className="muted">/ GLOBAL INTERNATIONAL AVIATION</span></span><span className="status"><i /> IDENTITY SERVICES ENABLED</span></footer>
  </main>;
}
