const domains = [
  ['01', 'International airports', 'A connected global airport directory'],
  ['02', 'Flight operations', 'Schedules, movements, and operational status'],
  ['03', 'Passenger services', 'Bookings, check-in, and journey workflows'],
  ['04', 'Aviation intelligence', 'Operational insights with clear data provenance'],
];
export default function App() {
  return <main className="shell">
    <nav className="nav"><a className="brand" href="/"><span className="brand-mark">S</span><span>SKYPORT <b>ATLAS</b></span></a><span className="environment"><i /> PLATFORM FOUNDATION</span></nav>
    <section className="hero"><div className="eyebrow"><span /> GLOBAL AVIATION OPERATIONS</div>
      <h1>One connected view of<br /><em>international aviation.</em></h1>
      <p className="intro">A unified operations and intelligence platform for major international airports, airlines, flight services, and the people who keep global travel moving.</p>
      <div className="hero-meta"><span><b>100+</b> target airports</span><span><b>3,000+</b> target flight records</span><span><b>Global</b> operational scope</span></div>
    </section>
    <section className="capabilities"><div className="section-heading"><span>PLATFORM DOMAINS</span><small>FOUNDATION RELEASE · 01</small></div>
      <div className="cards">{domains.map(([index, title, detail]) => <article className="card" key={index}><span className="card-index">{index}</span><h2>{title}</h2><p>{detail}</p><span className="card-arrow">↗</span></article>)}</div>
    </section>
    <footer><span>SKYPORT ATLAS <span className="muted">/ GLOBAL INTERNATIONAL AVIATION</span></span><span className="status"><i /> FOUNDATION ONLINE</span></footer>
  </main>;
}
