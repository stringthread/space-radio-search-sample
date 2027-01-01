import { useCallback } from "react";
import { sourceStrength } from "../../../domain/signal/signal";

const markerOpacityLevel = 0.28;

export function useMarkerOpacity() {
  return useCallback((
    directionStrength: number,
    frequency: number,
    sourceFrequency: number,
  ) => markerOpacityLevel * sourceStrength(directionStrength, frequency, sourceFrequency, true), []);
}
