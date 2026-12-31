export function StatusHeader({ foundCount, total }: { foundCount: number; total: number }) {
  return <header className="topbar">
    <div className="brand"><span className="brand-mark" aria-hidden="true">✳</span><div><strong>SPACE RADIO</strong><span>DEEP SPACE MONITORING SYSTEM</span></div></div>
    <div className="topbar-right"><span className="status-dot" /> SYSTEM ONLINE <span className="topbar-separator">/</span> {String(foundCount).padStart(2, "0")} / {String(total).padStart(2, "0")}</div>
  </header>;
}
