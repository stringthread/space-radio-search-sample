import type { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import type { Engine } from "@babylonjs/core/Engines/engine";
import { Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Scene } from "@babylonjs/core/scene";
import { isMarkerInRange } from "../../../domain/signal/signal";
import { SOURCES } from "../../../domain/source/sources";
import type { ActiveMarker, MarkerPosition } from "./radar";
import { radius } from "./radarGeometry";

export interface RadarMarkers {
  activeMarkers: ActiveMarker[];
  foundMarkers: MarkerPosition[];
}

export function createMarkerProjector(
  canvas: HTMLCanvasElement,
  engine: Engine,
  scene: Scene,
  camera: FreeCamera,
  directions: readonly Vector3[],
): (
  forward: Vector3,
  angles: readonly number[],
  strengths: readonly number[],
  foundIndices: readonly number[],
) => RadarMarkers {
  const identity = Matrix.Identity();
  return (forward, angles, strengths, foundIndices) => {
    const viewport = camera.viewport.toGlobal(engine.getRenderWidth(), engine.getRenderHeight());
    const project = (index: number): MarkerPosition | null => {
      const direction = directions[index];
      if (!direction || Vector3.Dot(forward, direction) <= 0) return null;
      const point = Vector3.Project(direction.scale(radius), identity, scene.getTransformMatrix(), viewport);
      if (point.z < 0 || point.z > 1 || point.x < 0 || point.x > viewport.width || point.y < 0 || point.y > viewport.height) return null;
      return {
        index,
        x: Math.round(point.x * canvas.clientWidth / viewport.width),
        y: Math.round(point.y * canvas.clientHeight / viewport.height),
      };
    };
    const activeMarkers: ActiveMarker[] = [];
    for (let i = 0; i < SOURCES.length; i++) {
      if (strengths[i] <= 0 || !isMarkerInRange(angles[i])) continue;
      const marker = project(i);
      if (marker) activeMarkers.push({ ...marker, directionalStrength: strengths[i] });
    }
    const foundMarkers: MarkerPosition[] = [];
    for (const index of foundIndices) {
      const marker = project(index);
      if (marker) foundMarkers.push(marker);
    }
    return { activeMarkers, foundMarkers };
  };
}
