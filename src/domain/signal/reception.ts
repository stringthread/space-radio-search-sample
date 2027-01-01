import { SOURCES } from "../source/sources";
import type { SearchState } from "./search";
import { evaluateSignals } from "./signal";

const radians = Math.PI / 180;

export const sourceDirections = SOURCES.map(({ azimuth, elevation }) => ({
  x: Math.sin(azimuth * radians) * Math.cos(elevation * radians),
  y: Math.sin(elevation * radians),
  z: Math.cos(azimuth * radians) * Math.cos(elevation * radians),
}));

export function evaluateReception(state: SearchState, forward: { x: number; y: number; z: number }) {
  const angles = sourceDirections.map((direction) =>
    Math.acos(Math.max(-1, Math.min(1,
      forward.x * direction.x + forward.y * direction.y + forward.z * direction.z))));
  const signals = evaluateSignals(SOURCES.map((source, index) => ({
    angle: angles[index],
    frequency: source.frequency,
    found: state.phase !== "searching" || state.foundIndices.includes(index),
  })), state.frequency);
  return { angles, signals };
}
