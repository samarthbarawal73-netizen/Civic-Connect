import PortalApp from "../components/PortalApp";

export default function Home() {
  return (
    <>
      <nav className="nav">
        <div className="nav-inner">
          <div className="logo">
            <div className="logo-badge">🏙️</div>
            CivicConnect AI
          </div>
          <div className="nav-links">
            <a href="#portal">Portal</a>
            <a href="#portal">Report</a>
            <a href="#portal">Track</a>
          </div>
        </div>
      </nav>
      <PortalApp />
      <footer>
        <p>🏙️ CivicConnect AI — Report. Resolve. Transform Your City. · Smart City Civic Tech for faster, transparent municipal grievance resolution.</p>
      </footer>
    </>
  );
}
