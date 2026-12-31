import type { RadarState } from "./radar";

export function RadarOverlay({ phase, lockedIndex }: { phase: RadarState["phase"]; lockedIndex: number | null }) {
  return <>
    <div className="radar-overlay" aria-hidden="true">
      <div className="radar-top"><span>CELESTIAL SPHERE</span><span>3D ANTENNA VIEW</span></div>
      <div className="radar-bottom"><span>FOV / 100°</span><span>●</span><span>ANTENNA VIEW</span></div>
    </div>
    <div className={`radar-center${phase === "searching" && lockedIndex !== null ? " locked" : ""}`} aria-hidden="true"><span /></div>
  </>;
}
