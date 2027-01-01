import type { AnimationEventHandler, CSSProperties, MouseEventHandler, RefObject } from "react";
import { SOURCES } from "../../../domain/source/sources";
import type { SearchPhase } from "../../../domain/signal/search";
import type { RadarReading } from "./radar";
import { useMarkerOpacity } from "./useMarkerOpacity";

interface SkyViewProps {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  onClick: MouseEventHandler<HTMLCanvasElement>;
  onPulse: AnimationEventHandler<HTMLDivElement>;
  tuningMode: boolean;
  phase: SearchPhase;
  reading: RadarReading;
  frequency: number;
  burstIndex: number | null;
}

export function SkyView({ canvasRef, onClick, onPulse, tuningMode, phase, reading, frequency, burstIndex }: SkyViewProps) {
  const markerOpacity = useMarkerOpacity();
  return <>
    <canvas ref={canvasRef} id="sky" aria-label="電波探索レーダー" onClick={onClick} />
    <div className="scanlines" aria-hidden="true" />
    <div className="vignette" aria-hidden="true" />
    <div className={`signal-border${tuningMode ? " no-pulse" : ""}`} aria-hidden="true" onAnimationIteration={onPulse} />
    {tuningMode && phase === "searching" && reading.activeMarkers.map((marker) =>
      <div key={marker.index} className="active-source" aria-hidden="true" style={{
        left: marker.x, top: marker.y,
        opacity: markerOpacity(marker.directionalStrength, frequency, SOURCES[marker.index].frequency),
      }} />)}
    {reading.foundMarkers.map((marker) => {
      const source = SOURCES[marker.index];
      if (!source) return null;
      const flip = marker.x > (canvasRef.current?.clientWidth ?? 0) - 260;
      const up = marker.y > (canvasRef.current?.clientHeight ?? 0) - 160;
      return <div key={source.id} className={`found-marker${flip ? " flip" : ""}${up ? " up" : ""}`} style={{ left: marker.x, top: marker.y }}>
        {tuningMode && <span className="found-marker-dot" />}
        {tuningMode && burstIndex === marker.index && <span className="discovery-effect" aria-hidden="true">
          <span className="discovery-ripple" />
          {Array.from({ length: 8 }, (_, index) => <span key={index} className="discovery-particle"
            style={{ "--angle": `${index * 45}deg` } as CSSProperties} />)}
        </span>}
        <div className="source-tooltip">
          <span className="tooltip-code">{source.id} / SIGNAL FOUND</span>
          <strong>{source.name}</strong>
          <span>{source.type} · {source.frequency} Hz</span>
          <small>{source.description}</small>
        </div>
      </div>;
    })}
  </>;
}
