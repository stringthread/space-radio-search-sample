import type { SearchPhase } from "../../../domain/signal/search";

export function AntennaPanel({ azimuth, elevation, hasSignal, phase }: {
  azimuth: string;
  elevation: string;
  hasSignal: boolean;
  phase: SearchPhase;
}) {
  return <section className="left-panel" aria-label="アンテナ情報">
    <div className="section-label"><span>01</span> ANTENNA CONTROL</div>
    <h1>未知の信号を<br />探してください<span className="accent">.</span></h1>
    <p className="description">天球に潜む電波の発信源。<br />アンテナと周波数を合わせて、<br />その声に耳を澄ませてください。</p>
    <div className="divider" />
    <div className="readout-label">ANTENNA DIRECTION <span>方位 / 仰角</span></div>
    <div className="coordinates">
      <div><small>AZ</small><strong>{azimuth}</strong><em>°</em></div>
      <div><small>EL</small><strong>{elevation}</strong><em>°</em></div>
    </div>
    <div className="divider" />
    <div className="signal-heading">SIGNAL STRENGTH</div>
    <div className={`signal-state${hasSignal || phase === "found" || phase === "clear" ? " active" : ""}`}><span className="state-light" /><span>{phase === "clear" ? "ALL SIGNALS FOUND" : phase === "found" ? "SIGNAL LOCKED" : hasSignal ? "SIGNAL DETECTED" : "SCANNING FOR SIGNAL"}</span></div>
  </section>;
}
