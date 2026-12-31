import { useCallback, useEffect, useRef, useState } from "react";
import type { AnimationEvent, CSSProperties } from "react";
import { createRadar } from "./radar";
import type { MarkerPosition, RadarReading, RadarState } from "./radar";
import { markerFrequencyStrength, sourceStrength } from "./signal";
import { SOURCES } from "./sources";

interface AudioSystem {
  context: AudioContext;
  tuned: OscillatorNode;
  tunedGain: GainNode;
  sources: { signal: OscillatorNode; gain: GainNode; level: number }[];
}

const sourceGainLevel = 0.025;
const tunedGainLevel = 0.0125;

function setTunedGain(audio: AudioSystem, value: number) {
  const now = audio.context.currentTime;
  audio.tunedGain.gain.cancelScheduledValues(now);
  audio.tunedGain.gain.setTargetAtTime(value, now, 0.03);
}

function updateSourceGains(audio: AudioSystem, strengths: readonly number[], frequency: number, tuning: boolean, enabled: boolean) {
  audio.sources.forEach((source, index) => {
    const level = enabled
      ? sourceGainLevel * sourceStrength(strengths[index] ?? 0, frequency, SOURCES[index].frequency, tuning)
      : 0;
    if (source.level === level) return;
    source.level = level;
    source.gain.gain.setTargetAtTime(level, audio.context.currentTime, 0.03);
  });
}

const initialReading: RadarReading = {
  azimuth: "000.0", elevation: "+00.0", strength: 0, sourceStrengths: SOURCES.map(() => 0),
  lockedIndex: null, activeMarkers: [], foundMarkers: [],
};

function sameMarker(a: MarkerPosition | null, b: MarkerPosition | null) {
  return a === b || (a !== null && b !== null && a.index === b.index && a.x === b.x && a.y === b.y);
}

function sameReading(a: RadarReading, b: RadarReading) {
  return a.azimuth === b.azimuth && a.elevation === b.elevation && a.strength === b.strength &&
    a.lockedIndex === b.lockedIndex &&
    a.sourceStrengths.length === b.sourceStrengths.length &&
    a.sourceStrengths.every((strength, index) => strength === b.sourceStrengths[index]) &&
    a.activeMarkers.length === b.activeMarkers.length &&
    a.activeMarkers.every((marker, index) => sameMarker(marker, b.activeMarkers[index] ?? null) &&
      marker.strength === b.activeMarkers[index]?.strength) &&
    a.foundMarkers.length === b.foundMarkers.length &&
    a.foundMarkers.every((marker, index) => sameMarker(marker, b.foundMarkers[index] ?? null));
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const radarRef = useRef<RadarState>({ yaw: 0, pitch: 0, frequency: 500, foundIndices: [], phase: "idle" });
  const audioRef = useRef<AudioSystem | null>(null);
  const soundRef = useRef(false);
  const directionStrengthsRef = useRef<number[]>(SOURCES.map(() => 0));
  const discoveryRequestedRef = useRef(false);
  const isolatingRef = useRef(false);
  const [reading, setReading] = useState(initialReading);
  const [frequency, setFrequency] = useState(500);
  const [phase, setPhase] = useState<RadarState["phase"]>("idle");
  const [foundIndices, setFoundIndices] = useState<number[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [isolating, setIsolating] = useState(false);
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
      audio.tuned.frequency.setTargetAtTime(next, audio.context.currentTime, 0.02);
      updateSourceGains(audio, directionStrengthsRef.current, next, isolatingRef.current, soundRef.current);
    }
  }, []);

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
        directionStrengthsRef.current = next.sourceStrengths;
        const audio = audioRef.current;
        if (audio) updateSourceGains(audio, next.sourceStrengths, state.frequency, isolatingRef.current,
          soundRef.current && state.phase === "searching");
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
    const setIsolation = (active: boolean) => {
      if (isolatingRef.current === active) return;
      isolatingRef.current = active;
      setIsolating(active);
      const audio = audioRef.current;
      if (audio && soundRef.current && radarRef.current.phase === "searching") {
        setTunedGain(audio, active ? tunedGainLevel : 0);
        updateSourceGains(audio, directionStrengthsRef.current, radarRef.current.frequency, active, true);
      }
    };
    const mouseDown = (event: MouseEvent) => {
      if (event.button !== 1) return;
      event.preventDefault();
      setIsolation(true);
    };
    const mouseUp = (event: MouseEvent) => {
      if (event.button === 1) setIsolation(false);
    };
    const releaseIsolation = () => setIsolation(false);
    const pointerLockChange = () => {
      if (document.pointerLockElement !== canvas) releaseIsolation();
    };
    document.addEventListener("mousemove", move);
    document.addEventListener("wheel", wheel, { passive: false });
    document.addEventListener("keydown", keydown);
    document.addEventListener("mousedown", mouseDown);
    document.addEventListener("mouseup", mouseUp);
    document.addEventListener("pointerlockchange", pointerLockChange);
    window.addEventListener("blur", releaseIsolation);
    return () => {
      document.removeEventListener("mousemove", move);
      document.removeEventListener("wheel", wheel);
      document.removeEventListener("keydown", keydown);
      document.removeEventListener("mousedown", mouseDown);
      document.removeEventListener("mouseup", mouseUp);
      document.removeEventListener("pointerlockchange", pointerLockChange);
      window.removeEventListener("blur", releaseIsolation);
      disposeRadar?.();
      const audio = audioRef.current;
      audioRef.current = null;
      if (audio) void audio.context.close().catch((error: unknown) => console.error("音声を終了できませんでした:", error));
    };
  }, [changeFrequency]);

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
        const context = new AudioContext();
        const tuned = context.createOscillator();
        const tunedGain = context.createGain();
        tuned.type = "sine";
        tunedGain.gain.value = 0;
        tuned.connect(tunedGain).connect(context.destination);
        tuned.start();
        const sources = SOURCES.map((source) => {
          const signal = context.createOscillator();
          const gain = context.createGain();
          signal.type = "sine";
          signal.frequency.value = source.frequency;
          gain.gain.value = 0;
          signal.connect(gain).connect(context.destination);
          signal.start();
          return { signal, gain, level: 0 };
        });
        audioRef.current = { context, tuned, tunedGain, sources };
      }
      const audio = audioRef.current;
      await audio.context.resume();
      if (radarRef.current.phase !== "searching") return;
      audio.tuned.frequency.setTargetAtTime(radarRef.current.frequency, audio.context.currentTime, 0.02);
      soundRef.current = true;
      setSoundEnabled(true);
      setTunedGain(audio, isolatingRef.current ? tunedGainLevel : 0);
      updateSourceGains(audio, directionStrengthsRef.current, radarRef.current.frequency, isolatingRef.current, true);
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
      updateSourceGains(audio, directionStrengthsRef.current, radarRef.current.frequency, isolatingRef.current, false);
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

  const clickSky = () => {
    if (radarRef.current.phase !== "searching") return;
    discoveryRequestedRef.current = true;
    if (document.pointerLockElement !== canvasRef.current) lockPointer();
  };

  const pulseSound = (event: AnimationEvent<HTMLDivElement>) => {
    if (event.animationName !== "signal-ripple" || event.pseudoElement !== "::after") return;
    const audio = audioRef.current;
    if (!audio || !soundRef.current || !isolatingRef.current || radarRef.current.phase !== "searching" ||
      !directionStrengthsRef.current.some((strength) => strength > 0)) return;
    const now = audio.context.currentTime;
    audio.tunedGain.gain.cancelScheduledValues(now);
    audio.tunedGain.gain.setValueAtTime(tunedGainLevel * 1.1, now);
    audio.tunedGain.gain.linearRampToValueAtTime(tunedGainLevel, now + 0.8);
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

  const position = (frequency - 200) / 800 * 100;
  const foundCount = foundIndices.length;
  const foundSources = foundIndices.map((index) => SOURCES[index]);

  return (
    <main className={`interface${vibrate ? " locked-on" : ""}`} onAnimationEnd={(event) => {
      if (event.target === event.currentTarget) setVibrate(false);
    }}>
      <canvas ref={canvasRef} id="sky" aria-label="電波探索レーダー" onClick={clickSky} />
      <div className="scanlines" aria-hidden="true" />
      <div className="vignette" aria-hidden="true" />
      <div className={`signal-border${isolating ? " no-pulse" : ""}`} aria-hidden="true" onAnimationIteration={pulseSound}
        style={{ "--signal-strength": phase === "searching" ? reading.strength : 0 } as CSSProperties} />
      {!isolating && phase === "searching" && reading.activeMarkers.map((marker) =>
        <div key={marker.index} className="active-source" aria-hidden="true" style={{
          left: marker.x, top: marker.y,
          opacity: marker.strength * 0.28 * markerFrequencyStrength(frequency, SOURCES[marker.index].frequency),
        }} />)}
      {reading.foundMarkers.map((marker) => {
        const source = SOURCES[marker.index];
        if (!source) return null;
        const flip = marker.x > (canvasRef.current?.clientWidth ?? 0) - 260;
        const up = marker.y > (canvasRef.current?.clientHeight ?? 0) - 160;
        return <div key={source.id} className={`found-marker${flip ? " flip" : ""}${up ? " up" : ""}`} style={{ left: marker.x, top: marker.y }}>
          {!isolating && <span className="found-marker-dot" />}
          {!isolating && burstIndex === marker.index && <span className="discovery-effect" aria-hidden="true">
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
      <header className="topbar">
        <div className="brand"><span className="brand-mark" aria-hidden="true">✳</span><div><strong>SPACE RADIO</strong><span>DEEP SPACE MONITORING SYSTEM</span></div></div>
        <div className="topbar-right"><span className="status-dot" /> SYSTEM ONLINE <span className="topbar-separator">/</span> {String(foundCount).padStart(2, "0")} / {String(SOURCES.length).padStart(2, "0")}</div>
      </header>
      <section className="left-panel" aria-label="アンテナ情報">
        <div className="section-label"><span>01</span> ANTENNA CONTROL</div>
        <h1>未知の信号を<br />探してください<span className="accent">.</span></h1>
        <p className="description">天球に潜む電波の発信源。<br />アンテナと周波数を合わせて、<br />その声に耳を澄ませてください。</p>
        <div className="divider" />
        <div className="readout-label">ANTENNA DIRECTION <span>方位 / 仰角</span></div>
        <div className="coordinates">
          <div><small>AZ</small><strong>{reading.azimuth}</strong><em>°</em></div>
          <div><small>EL</small><strong>{reading.elevation}</strong><em>°</em></div>
        </div>
        <div className="divider" />
        <div className="signal-heading">SIGNAL STRENGTH</div>
        <div className={`signal-state${reading.strength > 0 || phase === "found" || phase === "clear" ? " active" : ""}`}><span className="state-light" /><span>{phase === "clear" ? "ALL SIGNALS FOUND" : phase === "found" ? "SIGNAL LOCKED" : reading.strength > 0 ? "SIGNAL DETECTED" : "SCANNING FOR SIGNAL"}</span></div>
      </section>
      {foundCount > 0 && <section className="discovery-log" aria-label="発見済みの発信源">
        <div className="section-label"><span>03</span> SIGNAL LOG <b>{foundCount} / {SOURCES.length}</b></div>
        <ol>{foundSources.map((source) => <li key={source.id}><strong>{source.name}</strong><span>{source.id} / {source.type} / {source.frequency} Hz</span><small>{source.description}</small></li>)}</ol>
      </section>}
      <div className="radar-overlay" aria-hidden="true">
        <div className="radar-top"><span>CELESTIAL SPHERE</span><span>3D ANTENNA VIEW</span></div>
        <div className={`radar-center${phase === "searching" && reading.lockedIndex !== null ? " locked" : ""}`}><span /></div>
        <div className="radar-bottom"><span>FOV / 100°</span><span>●</span><span>ANTENNA VIEW</span></div>
      </div>
      <aside className="frequency-panel" aria-label="周波数調整">
        <div className="section-label"><span>02</span> FREQUENCY</div>
        <div className="frequency-value"><strong>{frequency}</strong><span>Hz</span></div><p>受信周波数</p>
        <div className="frequency-scale"><span className="scale-label top">1000</span><span className="scale-label bottom">200</span><div className="scale-track"><div className="scale-fill" style={{ height: `${position}%` }} /><div className="scale-marker" style={{ bottom: `${position}%` }} /></div><div className="scale-ticks" aria-hidden="true" /></div>
        <div className="frequency-hint"><span>↕</span> SCROLL TO TUNE</div>
        <div className="frequency-buttons"><button type="button" disabled={phase !== "searching"} aria-label="周波数を下げる" onClick={() => changeFrequency(-5)}>−</button><button type="button" disabled={phase !== "searching"} aria-label="周波数を上げる" onClick={() => changeFrequency(5)}>＋</button></div>
      </aside>
      {(phase === "found" || phase === "clear") && <section className="mission-result" aria-live="polite">
        <span>{phase === "clear" ? "MISSION COMPLETE" : "SIGNAL IDENTIFIED"} / {foundCount} OF {SOURCES.length}</span>
        <strong>{phase === "clear" ? "すべての信号を発見しました" : `${foundSources[foundCount - 1]?.name} を発見`}</strong>
        {phase === "found" && <button type="button" onClick={nextSource}>次の発信源を探す <span>↗</span></button>}
      </section>}
      <footer className="footer">
        <div className="controls"><span><b>MOVE</b> マウスで方向を調整</span><span><b>SCROLL</b> 周波数を調整</span><span><b>ESC</b> カーソルを解除</span></div>
        <button className="sound-toggle" type="button" aria-pressed={soundEnabled} disabled={phase !== "searching"} onClick={toggleSound}><span>◖))</span> SOUND {phase === "found" || phase === "clear" ? "PAUSED" : soundEnabled ? "ON" : "OFF"}</button>
        <div className="footer-code">SPACE RADIO LAB <span>©</span> 001</div>
      </footer>
      {phase === "idle" && <div className="start-screen"><div className="start-card">
        <div className="start-icon" aria-hidden="true"><span>✳</span></div>
        <div className="eyebrow">INCOMING TRANSMISSION <span>／</span> 受信準備</div>
        <h2>宇宙に、耳を澄ませる。</h2>
        <p>マウスで向きを変え、スクロールで周波数を調整。<br />向きと周波数を合わせてクリックし、信号を発見しましょう。<br />ホイールボタンを押して調整周波数の音を鳴らせます。</p>
        <button type="button" onClick={start}>探索をはじめる <span>↗</span></button>
        <small>音が流れます。音量にご注意ください。<br />クリックするとカーソルが固定されます。</small>
      </div></div>}
      <div className={`notice${notice ? " visible" : ""}`} role="status" aria-live="polite">{notice}</div>
    </main>
  );
}
