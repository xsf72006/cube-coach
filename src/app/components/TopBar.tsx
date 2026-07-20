export function TopBar() {
  return (
    <header className="topbar">
      <span className="wordmark">Cube Coach</span>
      <nav className="tabs" aria-label="Modes">
        <button className="tab active" aria-current="page">Exercise</button>
        <button className="tab" disabled title="Coming in a later update">
          Tutorial · soon
        </button>
      </nav>
    </header>
  );
}
