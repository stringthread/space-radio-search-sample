import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { evaluateSignals } from "../../../domain/signal/signal";
import { SOURCES } from "../../../domain/source/sources";
import type { RadarState } from "./radar";

export function evaluateRadarSignals(forward: Vector3, directions: readonly Vector3[], state: RadarState) {
  const angles = directions.map((target) =>
    Math.acos(Math.max(-1, Math.min(1, Vector3.Dot(forward, target)))));
  const signals = evaluateSignals(SOURCES.map((source, index) => ({
    angle: angles[index],
    frequency: source.frequency,
    found: state.phase !== "searching" || state.foundIndices.includes(index),
  })), state.frequency);
  return { angles, signals };
}
