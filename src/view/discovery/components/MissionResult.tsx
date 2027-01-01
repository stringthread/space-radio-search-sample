import type { SignalSource } from "../../../domain/source/sources";
import type { SearchPhase } from "../../../domain/signal/search";

export function MissionResult({ phase, sources, total, onNext }: {
  phase: SearchPhase;
  sources: readonly SignalSource[];
  total: number;
  onNext: () => void;
}) {
  if (phase !== "found" && phase !== "clear") return null;
  return <section className="mission-result" aria-live="polite">
    <span>{phase === "clear" ? "MISSION COMPLETE" : "SIGNAL IDENTIFIED"} / {sources.length} OF {total}</span>
    <strong>{phase === "clear" ? "すべての信号を発見しました" : `${sources[sources.length - 1]?.name} を発見`}</strong>
    {phase === "found" && <button type="button" onClick={onNext}>次の発信源を探す <span>↗</span></button>}
  </section>;
}
