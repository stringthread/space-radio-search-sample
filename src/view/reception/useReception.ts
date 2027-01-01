import { useCallback, useEffect, useRef, useState } from "react";
import type { AnimationEvent, RefObject } from "react";
import { evaluateReception } from "../../domain/signal/reception";
import { SOURCES } from "../../domain/source/sources";
import type { SearchSession } from "../common/searchSession";
import { closeAudioSystem, createAudioSystem, playVibrationSound, resumeAudioSystem, setTunedFrequency, setTunedGain, updateSourceGains } from "./audio/audio";
import { useAudioOutput } from "./audio/useAudioOutput";
import { createRadar } from "./radar/radar";
import type { MarkerPosition, RadarReading } from "./radar/radar";
import { createReceptionDirection } from "./receptionDirection";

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

export function useReception(
  sessionRef: RefObject<SearchSession>,
  canvasRef: RefObject<HTMLCanvasElement | null>,
  processDiscovery: (lockedIndex: number | null) => void,
  setNotice: (message: string) => void,
) {
  const { sourceGain, tunedGain } = useAudioOutput();
  const [reading, setReading] = useState(initialReading);
  const [soundEnabled, setSoundEnabled] = useState(sessionRef.current.soundEnabled);
  const [vibrate, setVibrate] = useState(false);
  const previousLockedIndex = useRef<number | null>(null);

  const handleMouseMove = useCallback((event: MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas || document.pointerLockElement !== canvas) return;
    const state = sessionRef.current;
    state.yaw += event.movementX * 0.0025;
    state.pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, state.pitch - event.movementY * 0.0025));
  }, [canvasRef, sessionRef]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposeRadar: (() => void) | undefined;
    try {
      const radar = createRadar(canvas);
      const direction = createReceptionDirection();
      const frame = () => {
        const state = sessionRef.current;
        const evaluation = evaluateReception(state, direction(state.yaw, state.pitch));
        const next = radar.render(state, evaluation);
        if (next.lockedIndex !== previousLockedIndex.current) {
          previousLockedIndex.current = next.lockedIndex;
          if (next.lockedIndex !== null) {
            setVibrate(true);
            if (state.audio && state.soundEnabled) playVibrationSound(state.audio);
          }
        }
        processDiscovery(next.lockedIndex);
        setReading((previous) => sameReading(previous, next) ? previous : next);
        state.directionalStrengths = next.directionalStrengths;
        if (state.audio) updateSourceGains(state.audio, next.directionalStrengths, state.frequency, state.tuningMode,
          state.soundEnabled && state.phase === "searching", sourceGain);
      };
      radar.engine.runRenderLoop(frame);
      disposeRadar = () => {
        radar.engine.stopRenderLoop(frame);
        radar.dispose();
      };
    } catch (error) {
      console.error("レーダーを初期化できませんでした:", error);
      setNotice("レーダーを表示できませんでした。WebGL に対応したブラウザを使用してください。");
    }
    return () => {
      disposeRadar?.();
      const state = sessionRef.current;
      const audio = state.audio;
      state.audio = null;
      if (audio) closeAudioSystem(audio);
    };
  }, [canvasRef, processDiscovery, sessionRef, setNotice, sourceGain]);

  const enableSound = useCallback(async () => {
    const state = sessionRef.current;
    try {
      if (!state.audio) state.audio = createAudioSystem();
      const audio = state.audio;
      await resumeAudioSystem(audio);
      if (state.phase !== "searching") return;
      setTunedFrequency(audio, state.frequency);
      state.soundEnabled = true;
      setSoundEnabled(true);
      setTunedGain(audio, state.tuningMode ? tunedGain : 0);
      updateSourceGains(audio, state.directionalStrengths, state.frequency, state.tuningMode, true, sourceGain);
    } catch (error) {
      console.error("音声を開始できませんでした:", error);
      setNotice("音声を開始できませんでした。SOUND を押して再試行してください。");
    }
  }, [sessionRef, setNotice, sourceGain, tunedGain]);

  const toggleSound = useCallback(() => {
    const state = sessionRef.current;
    if (!state.soundEnabled) {
      void enableSound();
      return;
    }
    state.soundEnabled = false;
    setSoundEnabled(false);
    if (state.audio) {
      setTunedGain(state.audio, 0);
      updateSourceGains(state.audio, state.directionalStrengths, state.frequency, state.tuningMode, false, sourceGain);
    }
  }, [enableSound, sessionRef, sourceGain]);

  const clearReading = useCallback(() => {
    previousLockedIndex.current = null;
    setVibrate(false);
    setReading((previous) => ({ ...previous, lockedIndex: null, activeMarkers: [] }));
  }, []);

  const endVibration = useCallback((event: AnimationEvent<HTMLElement>) => {
    if (event.target === event.currentTarget) setVibrate(false);
  }, []);

  return { reading, soundEnabled, vibrate, enableSound, toggleSound, clearReading, handleMouseMove, endVibration };
}
