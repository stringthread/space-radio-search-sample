import { useCallback } from "react";
import { sourceStrength } from "../../../domain/signal/signal";

const markerOpacityLevel = 0.28;
const shownRange = 15;

export function useMarkerOpacity() {
  return useCallback(
    (directionStrength: number, frequency: number, sourceFrequency: number) => {
      // 発散を避けるためのepsとして-1している
      if (Math.abs(frequency - sourceFrequency) > shownRange - 1) return 0;

      const baseStrength = sourceStrength(
        directionStrength,
        frequency,
        sourceFrequency,
        true,
      );
      const sqDiff = Math.pow(frequency - sourceFrequency, 2);
      const bump = Math.exp(-sqDiff / (Math.pow(shownRange, 2) - sqDiff));
      return markerOpacityLevel * baseStrength * bump;
    },
    [],
  );
}
