import type { evaluateSignals } from "../../../domain/signal/signal";
import type { RadarReading } from "./radar";
import { radians } from "./radarGeometry";
import type { RadarMarkers } from "./radarProjection";

function formatCoordinates(yaw: number, pitch: number): Pick<RadarReading, "azimuth" | "elevation"> {
  const azimuthDegrees = ((yaw / radians % 360) + 360) % 360;
  const elevationDegrees = pitch / radians;
  return {
    azimuth: azimuthDegrees.toFixed(1).padStart(5, "0"),
    elevation: `${elevationDegrees < 0 ? "-" : "+"}${Math.abs(elevationDegrees).toFixed(1).padStart(4, "0")}`,
  };
}

export function createReading(
  yaw: number,
  pitch: number,
  signals: ReturnType<typeof evaluateSignals>,
  markers: RadarMarkers,
): RadarReading {
  return {
    ...formatCoordinates(yaw, pitch),
    strongestDirectionalStrength: signals.strength,
    directionalStrengths: signals.strengths,
    lockedIndex: signals.lockedIndex,
    ...markers,
  };
}
