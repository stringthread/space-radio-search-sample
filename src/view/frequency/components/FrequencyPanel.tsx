import type { SearchPhase } from "../../../domain/signal/search";

interface FrequencyPanelProps {
  frequency: number;
  tuningMode: boolean;
  soundEnabled: boolean;
  phase: SearchPhase;
  changeFrequency: (delta: number) => void;
}

export function FrequencyPanel({ frequency, tuningMode, soundEnabled, phase, changeFrequency }: FrequencyPanelProps) {
  const position = (frequency - 200) / 800 * 100;
  return <aside className="frequency-panel" aria-label="周波数調整">
    <div className="section-label"><span>02</span> FREQUENCY</div>
    <div className={`frequency-value${tuningMode && soundEnabled && phase === "searching" ? "" : " tone-muted"}`}><strong>{frequency}</strong><span>Hz</span></div>
    <p>受信周波数</p>
    <div className={`frequency-mode${tuningMode ? " active" : ""}`} role="status">TONE MODE {tuningMode ? "ON" : "OFF"}</div>
    <div className="frequency-scale"><span className="scale-label top">1000</span><span className="scale-label bottom">200</span><div className="scale-track"><div className="scale-fill" style={{ height: `${position}%` }} /><div className="scale-marker" style={{ bottom: `${position}%` }} /></div><div className="scale-ticks" aria-hidden="true" /></div>
    <div className="frequency-hint"><span>↕</span> SCROLL TO TUNE</div>
    <div className="frequency-buttons"><button type="button" disabled={phase !== "searching"} aria-label="周波数を下げる" onClick={() => changeFrequency(-5)}>−</button><button type="button" disabled={phase !== "searching"} aria-label="周波数を上げる" onClick={() => changeFrequency(5)}>＋</button></div>
  </aside>;
}
