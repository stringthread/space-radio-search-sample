import type { SearchPhase } from "../../../domain/signal/search";

export function ControlFooter({ phase, soundEnabled, onToggleSound }: {
  phase: SearchPhase;
  soundEnabled: boolean;
  onToggleSound: () => void;
}) {
  return <footer className="footer">
    <div className="controls"><span><b>MOVE</b> マウスで方向を調整</span><span><b>SCROLL</b> 周波数を調整</span><span><b>ESC</b> カーソルを解除</span></div>
    <button className="sound-toggle" type="button" aria-pressed={soundEnabled} disabled={phase !== "searching"} onClick={onToggleSound}><span>◖))</span> SOUND {phase === "found" || phase === "clear" ? "PAUSED" : soundEnabled ? "ON" : "OFF"}</button>
    <div className="footer-code">SPACE RADIO LAB <span>©</span> 001</div>
  </footer>;
}
