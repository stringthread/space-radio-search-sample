import type { SearchPhase } from "../../../domain/signal/search";

export function RadarOverlay({ phase, lockedIndex }: { phase: SearchPhase; lockedIndex: number | null }) {
  return <>
    <div className="radar-overlay" aria-hidden="true">
      <div className="radar-top"><span>CELESTIAL SPHERE</span><span>3D ANTENNA VIEW</span></div>
      <div className="radar-bottom"><span>FOV / 100°</span><span>●</span><span>ANTENNA VIEW</span></div>
    </div>
    <div className={`radar-center${phase === "searching" && lockedIndex !== null ? " locked" : ""}`} aria-hidden="true"><span /></div>
  </>;
}
