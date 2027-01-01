import { useCallback } from "react";
import { sourceStrength } from "../../../domain/signal/signal";

const sourceGainLevel = 0.025;
const tunedGainLevel = 0.0125;
const tunedPulseMultiplier = 1.1;

export function useAudioOutput() {
  const sourceGain = useCallback((
    directionStrength: number,
    frequency: number,
    sourceFrequency: number,
    tuning: boolean,
    enabled: boolean,
  ) => enabled
    ? sourceGainLevel * sourceStrength(directionStrength, frequency, sourceFrequency, tuning)
    : 0, []);

  return {
    sourceGain,
    tunedGain: tunedGainLevel,
    tunedPulseGain: tunedGainLevel * tunedPulseMultiplier,
  };
}
