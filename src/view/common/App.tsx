import { useCallback, useEffect, useRef, useState } from "react";
import type { AnimationEvent, MouseEvent as ReactMouseEvent } from "react";
import { SOURCES } from "../../domain/source/sources";
import { closeAudioSystem, createAudioSystem, pulseTunedGain, resumeAudioSystem, setTunedFrequency, setTunedGain, updateSourceGains } from "../audio/audio";
import type { AudioSystem } from "../audio/audio";
import { useAudioOutput } from "../audio/useAudioOutput";
import { AntennaPanel } from "../components/antenna/AntennaPanel";
import { StatusHeader } from "../components/app-status/StatusHeader";
import { ControlFooter } from "../components/controls/ControlFooter";
import { DiscoveryLog } from "../components/discovery/DiscoveryLog";
import { MissionResult } from "../components/discovery/MissionResult";
import { FrequencyPanel } from "../components/frequency/FrequencyPanel";
import { Notice } from "../components/notification/Notice";
import { StartScreen } from "../components/onboarding/StartScreen";
import { createRadar } from "../components/radar/radar";
import type { MarkerPosition, RadarReading, RadarState } from "../components/radar/radar";
import { RadarOverlay } from "../components/radar/RadarOverlay";
import { SkyView } from "../components/radar/SkyView";

const initialReading: RadarReading = {
  azimuth: "000.0", elevation: "+00.0", strongestDirectionalStrength: 0, directionalStrengths: SOURCES.map(() => 0),
  lockedIndex: null, activeMarkers: [], foundMarkers: [],
};

function sameMarker(a: MarkerPosition | null, b: MarkerPosition | null) {
  return a === b || (a !== null && b !== null && a.index === b.index && a.x === b.x && a.y === b.y);
}

function sameReading(a: RadarReading, b: RadarReading) {
  return a.azimuth === b.azimuth && a.elevation === b.elevation && a.strongestDirectionalStrength === b.strongestDirectionalStrength &&
    a.lockedIndex === b.lockedIndex &&
    a.directionalStrengths.length === b.directionalStrengths.length &&
    a.directionalStrengths.every((strength, index) => strength === b.directionalStrengths[index]) &&
    a.activeMarkers.length === b.activeMarkers.length &&
    a.activeMarkers.every((marker, index) => sameMarker(marker, b.activeMarkers[index] ?? null) &&
      marker.directionalStrength === b.activeMarkers[index]?.directionalStrength) &&
    a.foundMarkers.length === b.foundMarkers.length &&
    a.foundMarkers.every((marker, index) => sameMarker(marker, b.foundMarkers[index] ?? null));
}

export default function App() {
  const { sourceGain, tunedGain, tunedPulseGain } = useAudioOutput();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const radarRef = useRef<RadarState>({ yaw: 0, pitch: 0, frequency: 500, foundIndices: [], phase: "idle" });
  const audioRef = useRef<AudioSystem | null>(null);
  const soundRef = useRef(false);
  const directionStrengthsRef = useRef<number[]>(SOURCES.map(() => 0));
  const discoveryRequestedRef = useRef(false);
  const tuningModeRef = useRef(false);
  const [reading, setReading] = useState(initialReading);
  const [frequency, setFrequency] = useState(500);
  const [phase, setPhase] = useState<RadarState["phase"]>("idle");
  const [foundIndices, setFoundIndices] = useState<number[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [tuningMode, setTuningMode] = useState(false);
  const [vibrate, setVibrate] = useState(false);
  const [burstIndex, setBurstIndex] = useState<number | null>(null);
  const [notice, setNotice] = useState("");

  const changeFrequency = useCallback((delta: number) => {
    if (radarRef.current.phase !== "searching") return;
    const next = Math.max(200, Math.min(1000, radarRef.current.frequency + delta));
    radarRef.current.frequency = next;
    setFrequency(next);
    const audio = audioRef.current;
    if (audio) {
      setTunedFrequency(audio, next);
      updateSourceGains(audio, directionStrengthsRef.current, next, tuningModeRef.current, soundRef.current, sourceGain);
    }
  }, [sourceGain]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposeRadar: (() => void) | undefined;
    try {
      disposeRadar = createRadar(canvas, radarRef.current, (next) => {
        const state = radarRef.current;
        const discoveryRequested = discoveryRequestedRef.current;
        discoveryRequestedRef.current = false;
        if (discoveryRequested && next.lockedIndex !== null && state.phase === "searching") {
          setBurstIndex(next.lockedIndex);
          state.foundIndices = [...state.foundIndices, next.lockedIndex];
          state.phase = state.foundIndices.length === SOURCES.length ? "clear" : "found";
          setFoundIndices(state.foundIndices);
          setPhase(state.phase);
          setVibrate(true);
          const audio = audioRef.current;
          if (audio) {
            setTunedGain(audio, 0);
          }
          if (document.pointerLockElement === canvas) document.exitPointerLock();
        }
        setReading((previous) => sameReading(previous, next) ? previous : next);
        directionStrengthsRef.current = next.directionalStrengths;
        const audio = audioRef.current;
        if (audio) updateSourceGains(audio, next.directionalStrengths, state.frequency, tuningModeRef.current,
          soundRef.current && state.phase === "searching", sourceGain);
      });
    } catch (error) {
      console.error("レーダーを初期化できませんでした:", error);
      setNotice("レーダーを表示できませんでした。WebGL に対応したブラウザを使用してください。");
    }

    const move = (event: MouseEvent) => {
      if (document.pointerLockElement !== canvas) return;
      radarRef.current.yaw += event.movementX * 0.0025;
      radarRef.current.pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, radarRef.current.pitch - event.movementY * 0.0025));
    };
    const wheel = (event: WheelEvent) => {
      if (event.target instanceof Element && event.target.closest(".discovery-log")) return;
      event.preventDefault();
      if (event.deltaY !== 0) changeFrequency(event.deltaY < 0 ? 5 : -5);
    };
    const keydown = (event: KeyboardEvent) => {
      if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        event.preventDefault();
        changeFrequency(event.key === "ArrowUp" ? 5 : -5);
      }
    };
    const mouseDown = (event: MouseEvent) => {
      if (event.button !== 1 || radarRef.current.phase !== "searching") return;
      event.preventDefault();
      const active = !tuningModeRef.current;
      tuningModeRef.current = active;
      setTuningMode(active);
      const audio = audioRef.current;
      if (audio && soundRef.current && radarRef.current.phase === "searching") {
        setTunedGain(audio, active ? tunedGain : 0);
        updateSourceGains(audio, directionStrengthsRef.current, radarRef.current.frequency, active, true, sourceGain);
      }
    };
    document.addEventListener("mousemove", move);
    document.addEventListener("wheel", wheel, { passive: false });
    document.addEventListener("keydown", keydown);
    document.addEventListener("mousedown", mouseDown);
    return () => {
      document.removeEventListener("mousemove", move);
      document.removeEventListener("wheel", wheel);
      document.removeEventListener("keydown", keydown);
      document.removeEventListener("mousedown", mouseDown);
      disposeRadar?.();
      const audio = audioRef.current;
      audioRef.current = null;
      if (audio) closeAudioSystem(audio);
    };
  }, [changeFrequency, sourceGain, tunedGain]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (burstIndex === null) return;
    const timer = window.setTimeout(() => setBurstIndex(null), 1000);
    return () => window.clearTimeout(timer);
  }, [burstIndex]);

  const enableSound = async () => {
    try {
      if (!audioRef.current) {
        audioRef.current = createAudioSystem();
      }
      const audio = audioRef.current;
      await resumeAudioSystem(audio);
      if (radarRef.current.phase !== "searching") return;
      setTunedFrequency(audio, radarRef.current.frequency);
      soundRef.current = true;
      setSoundEnabled(true);
      setTunedGain(audio, tuningModeRef.current ? tunedGain : 0);
      updateSourceGains(audio, directionStrengthsRef.current, radarRef.current.frequency, tuningModeRef.current, true, sourceGain);
    } catch (error) {
      console.error("音声を開始できませんでした:", error);
      setNotice("音声を開始できませんでした。SOUND を押して再試行してください。");
    }
  };

  const toggleSound = () => {
    if (!soundRef.current) {
      void enableSound();
      return;
    }
    soundRef.current = false;
    setSoundEnabled(false);
    const audio = audioRef.current;
    if (audio) {
      setTunedGain(audio, 0);
      updateSourceGains(audio, directionStrengthsRef.current, radarRef.current.frequency, tuningModeRef.current, false, sourceGain);
    }
  };

  const lockPointer = () => {
    const canvas = canvasRef.current;
    if (!canvas?.requestPointerLock) {
      setNotice("このブラウザはマウスの固定に対応していません。");
      return;
    }
    try {
      const result = canvas.requestPointerLock();
      if (result) void result.catch((error: unknown) => {
        console.error("マウスを固定できませんでした:", error);
        setNotice("マウスを固定できませんでした。画面をクリックして再試行してください。");
      });
    } catch (error) {
      console.error("マウスを固定できませんでした:", error);
      setNotice("マウスを固定できませんでした。画面をクリックして再試行してください。");
    }
  };

  const clickSky = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    if (event.button !== 0 || radarRef.current.phase !== "searching") return;
    discoveryRequestedRef.current = true;
    if (document.pointerLockElement !== canvasRef.current) lockPointer();
  };

  const pulseSound = (event: AnimationEvent<HTMLDivElement>) => {
    if (event.animationName !== "signal-ripple" || event.pseudoElement !== "::after") return;
    const audio = audioRef.current;
    if (!audio || !soundRef.current || !tuningModeRef.current || radarRef.current.phase !== "searching" ||
      !directionStrengthsRef.current.some((strength) => strength > 0)) return;
    pulseTunedGain(audio, tunedPulseGain, tunedGain);
  };

  const start = () => {
    radarRef.current.phase = "searching";
    setPhase("searching");
    void enableSound();
    lockPointer();
  };

  const nextSource = () => {
    radarRef.current.phase = "searching";
    directionStrengthsRef.current = SOURCES.map(() => 0);
    discoveryRequestedRef.current = false;
    setReading((previous) => ({ ...previous, lockedIndex: null, activeMarkers: [] }));
    setVibrate(false);
    setBurstIndex(null);
    setPhase("searching");
    if (soundRef.current) void enableSound();
    lockPointer();
  };

  const foundCount = foundIndices.length;
  const foundSources = foundIndices.map((index) => SOURCES[index]);
  return (
    <main className={`interface${vibrate ? " locked-on" : ""}`} onAnimationEnd={(event) => {
      if (event.target === event.currentTarget) setVibrate(false);
    }}>
      <SkyView canvasRef={canvasRef} onClick={clickSky} onPulse={pulseSound} tuningMode={tuningMode}
        phase={phase} reading={reading} frequency={frequency} burstIndex={burstIndex} />
      <StatusHeader foundCount={foundCount} total={SOURCES.length} />
      <AntennaPanel azimuth={reading.azimuth} elevation={reading.elevation}
        hasSignal={reading.strongestDirectionalStrength > 0} phase={phase} />
      <DiscoveryLog sources={foundSources} total={SOURCES.length} />
      <RadarOverlay phase={phase} lockedIndex={reading.lockedIndex} />
      <FrequencyPanel frequency={frequency} tuningMode={tuningMode} soundEnabled={soundEnabled}
        phase={phase} changeFrequency={changeFrequency} />
      <MissionResult phase={phase} sources={foundSources} total={SOURCES.length} onNext={nextSource} />
      <ControlFooter phase={phase} soundEnabled={soundEnabled} onToggleSound={toggleSound} />
      {phase === "idle" && <StartScreen onStart={start} />}
      <Notice message={notice} />
    </main>
  );
}
