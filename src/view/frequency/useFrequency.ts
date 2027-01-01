import { useCallback, useState } from "react";
import type { AnimationEvent, RefObject } from "react";
import type { SearchSession } from "../common/searchSession";
import { pulseTunedGain, setTunedFrequency, setTunedGain, updateSourceGains } from "../reception/audio/audio";
import { useAudioOutput } from "../reception/audio/useAudioOutput";

export function useFrequency(sessionRef: RefObject<SearchSession>) {
  const { sourceGain, tunedGain, tunedPulseGain } = useAudioOutput();
  const [frequency, setFrequency] = useState(sessionRef.current.frequency);
  const [tuningMode, setTuningMode] = useState(sessionRef.current.tuningMode);

  const changeFrequency = useCallback((delta: number) => {
    const state = sessionRef.current;
    if (state.phase !== "searching") return;
    const next = Math.max(200, Math.min(1000, state.frequency + delta));
    state.frequency = next;
    setFrequency(next);
    if (state.audio) {
      setTunedFrequency(state.audio, next);
      updateSourceGains(state.audio, state.directionalStrengths, next, state.tuningMode, state.soundEnabled, sourceGain);
    }
  }, [sessionRef, sourceGain]);

  const handleWheel = useCallback((event: WheelEvent) => {
    if (event.target instanceof Element && event.target.closest(".discovery-log")) return;
    event.preventDefault();
    if (event.deltaY !== 0) changeFrequency(event.deltaY < 0 ? 5 : -5);
  }, [changeFrequency]);

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      changeFrequency(event.key === "ArrowUp" ? 5 : -5);
    }
  }, [changeFrequency]);

  const handleMouseDown = useCallback((event: MouseEvent) => {
    const state = sessionRef.current;
    if (event.button !== 1 || state.phase !== "searching") return;
    event.preventDefault();
    state.tuningMode = !state.tuningMode;
    setTuningMode(state.tuningMode);
    if (state.audio && state.soundEnabled) {
      setTunedGain(state.audio, state.tuningMode ? tunedGain : 0);
      updateSourceGains(state.audio, state.directionalStrengths, state.frequency, state.tuningMode, true, sourceGain);
    }
  }, [sessionRef, sourceGain, tunedGain]);

  const pulseSound = useCallback((event: AnimationEvent<HTMLDivElement>) => {
    if (event.animationName !== "signal-ripple" || event.pseudoElement !== "::after") return;
    const state = sessionRef.current;
    if (!state.audio || !state.soundEnabled || !state.tuningMode || state.phase !== "searching" ||
      !state.directionalStrengths.some((strength) => strength > 0)) return;
    pulseTunedGain(state.audio, tunedPulseGain, tunedGain);
  }, [sessionRef, tunedGain, tunedPulseGain]);

  return { frequency, tuningMode, changeFrequency, handleWheel, handleKeyDown, handleMouseDown, pulseSound };
}
