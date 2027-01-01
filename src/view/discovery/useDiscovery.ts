import { useCallback, useEffect, useState } from "react";
import type { MouseEvent as ReactMouseEvent, RefObject } from "react";
import type { SearchPhase } from "../../domain/signal/search";
import { SOURCES } from "../../domain/source/sources";
import type { SearchSession } from "../common/searchSession";
import { setTunedGain } from "../reception/audio/audio";
import { playFoundSound } from "./audio";

export function useDiscovery(
  sessionRef: RefObject<SearchSession>,
  canvasRef: RefObject<HTMLCanvasElement | null>,
  setNotice: (message: string) => void,
) {
  const [phase, setPhase] = useState<SearchPhase>(sessionRef.current.phase);
  const [foundIndices, setFoundIndices] = useState<number[]>([]);
  const [burstIndex, setBurstIndex] = useState<number | null>(null);

  useEffect(() => {
    if (burstIndex === null) return;
    const timer = window.setTimeout(() => setBurstIndex(null), 1000);
    return () => window.clearTimeout(timer);
  }, [burstIndex]);

  const lockPointer = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas?.requestPointerLock) {
      setNotice("このブラウザはマウスの固定に対応していません。");
      return;
    }
    try {
      const result = canvas.requestPointerLock();
      if (result)
        void result.catch((error: unknown) => {
          console.error("マウスを固定できませんでした:", error);
          setNotice(
            "マウスを固定できませんでした。画面をクリックして再試行してください。",
          );
        });
    } catch (error) {
      console.error("マウスを固定できませんでした:", error);
      setNotice(
        "マウスを固定できませんでした。画面をクリックして再試行してください。",
      );
    }
  }, [canvasRef, setNotice]);

  const clickSky = useCallback(
    (event: ReactMouseEvent<HTMLCanvasElement>) => {
      const state = sessionRef.current;
      if (event.button !== 0 || state.phase !== "searching") return;
      state.discoveryRequested = true;
      if (document.pointerLockElement !== canvasRef.current) lockPointer();
    },
    [canvasRef, lockPointer, sessionRef],
  );

  const processDiscovery = useCallback(
    (lockedIndex: number | null) => {
      const state = sessionRef.current;
      const requested = state.discoveryRequested;
      state.discoveryRequested = false;
      if (!requested || lockedIndex === null || state.phase !== "searching")
        return;
      setBurstIndex(lockedIndex);
      state.foundIndices = [...state.foundIndices, lockedIndex];
      state.phase =
        state.foundIndices.length === SOURCES.length ? "clear" : "found";
      setFoundIndices(state.foundIndices);
      setPhase(state.phase);
      playFoundSound();
      if (state.audio) setTunedGain(state.audio, 0);
      if (document.pointerLockElement === canvasRef.current)
        document.exitPointerLock();
    },
    [canvasRef, sessionRef],
  );

  const start = useCallback(
    (enableSound: () => Promise<void>) => {
      sessionRef.current.phase = "searching";
      setPhase("searching");
      void enableSound();
      lockPointer();
    },
    [lockPointer, sessionRef],
  );

  const nextSource = useCallback(
    (enableSound: () => Promise<void>, clearReading: () => void) => {
      const state = sessionRef.current;
      state.phase = "searching";
      state.directionalStrengths = SOURCES.map(() => 0);
      state.discoveryRequested = false;
      clearReading();
      setBurstIndex(null);
      setPhase("searching");
      if (state.soundEnabled) void enableSound();
      lockPointer();
    },
    [lockPointer, sessionRef],
  );

  return {
    phase,
    foundIndices,
    burstIndex,
    clickSky,
    processDiscovery,
    start,
    nextSource,
  };
}
