import { useCallback } from "react";
import { sourceStrength } from "./signal";

const sourceGainLevel = 0.025;
const tunedGainLevel = 0.0125;
const markerOpacityLevel = 0.28;
const tunedPulseMultiplier = 1.1;

export function useSignalOutput() {
  const sourceGain = useCallback((
    directionStrength: number,
    frequency: number,
    sourceFrequency: number,
    tuning: boolean,
    enabled: boolean,
  ) => enabled
    ? sourceGainLevel * sourceStrength(directionStrength, frequency, sourceFrequency, tuning)
    : 0, []);

  const markerOpacity = useCallback((
    directionStrength: number,
    frequency: number,
    sourceFrequency: number,
  ) => markerOpacityLevel * sourceStrength(directionStrength, frequency, sourceFrequency, true), []);

  return {
    sourceGain,
    markerOpacity,
    tunedGain: tunedGainLevel,
    tunedPulseGain: tunedGainLevel * tunedPulseMultiplier,
  };
}
