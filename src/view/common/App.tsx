import { useEffect, useRef, useState } from "react";
import { SOURCES } from "../../domain/source/sources";
import { StatusHeader } from "../components/app-status/StatusHeader";
import { ControlFooter } from "../components/controls/ControlFooter";
import { Notice } from "../components/notification/Notice";
import { StartScreen } from "../components/onboarding/StartScreen";
import { DiscoveryLog } from "../discovery/components/DiscoveryLog";
import { MissionResult } from "../discovery/components/MissionResult";
import { useDiscovery } from "../discovery/useDiscovery";
import { FrequencyPanel } from "../frequency/components/FrequencyPanel";
import { useFrequency } from "../frequency/useFrequency";
import { AntennaPanel } from "../reception/antenna/AntennaPanel";
import { RadarOverlay } from "../reception/radar/RadarOverlay";
import { SkyView } from "../reception/radar/SkyView";
import { useReception } from "../reception/useReception";
import { createSearchSession } from "./searchSession";

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sessionRef = useRef(createSearchSession());
  const [notice, setNotice] = useState("");
  const discovery = useDiscovery(sessionRef, canvasRef, setNotice);
  const reception = useReception(sessionRef, canvasRef, discovery.processDiscovery, setNotice);
  const frequency = useFrequency(sessionRef);

  useEffect(() => {
    if (!canvasRef.current) return;
    document.addEventListener("mousemove", reception.handleMouseMove);
    document.addEventListener("wheel", frequency.handleWheel, { passive: false });
    document.addEventListener("keydown", frequency.handleKeyDown);
    document.addEventListener("mousedown", frequency.handleMouseDown);
    return () => {
      document.removeEventListener("mousemove", reception.handleMouseMove);
      document.removeEventListener("wheel", frequency.handleWheel);
      document.removeEventListener("keydown", frequency.handleKeyDown);
      document.removeEventListener("mousedown", frequency.handleMouseDown);
    };
  }, [reception.handleMouseMove, frequency.handleWheel, frequency.handleKeyDown, frequency.handleMouseDown]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const foundCount = discovery.foundIndices.length;
  const foundSources = discovery.foundIndices.map((index) => SOURCES[index]);
  return (
    <main className={`interface${discovery.vibrate ? " locked-on" : ""}`} onAnimationEnd={discovery.endVibration}>
      <SkyView canvasRef={canvasRef} onClick={discovery.clickSky} onPulse={frequency.pulseSound}
        tuningMode={frequency.tuningMode} phase={discovery.phase} reading={reception.reading}
        frequency={frequency.frequency} burstIndex={discovery.burstIndex} />
      <StatusHeader foundCount={foundCount} total={SOURCES.length} />
      <AntennaPanel azimuth={reception.reading.azimuth} elevation={reception.reading.elevation}
        hasSignal={reception.reading.strongestDirectionalStrength > 0} phase={discovery.phase} />
      <DiscoveryLog sources={foundSources} total={SOURCES.length} />
      <RadarOverlay phase={discovery.phase} lockedIndex={reception.reading.lockedIndex} />
      <FrequencyPanel frequency={frequency.frequency} tuningMode={frequency.tuningMode} soundEnabled={reception.soundEnabled}
        phase={discovery.phase} changeFrequency={frequency.changeFrequency} />
      <MissionResult phase={discovery.phase} sources={foundSources} total={SOURCES.length}
        onNext={() => discovery.nextSource(reception.enableSound, reception.clearReading)} />
      <ControlFooter phase={discovery.phase} soundEnabled={reception.soundEnabled} onToggleSound={reception.toggleSound} />
      {discovery.phase === "idle" && <StartScreen onStart={() => discovery.start(reception.enableSound)} />}
      <Notice message={notice} />
    </main>
  );
}
