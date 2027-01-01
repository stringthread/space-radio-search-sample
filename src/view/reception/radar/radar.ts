import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { Engine } from "@babylonjs/core/Engines/engine";
import { Axis } from "@babylonjs/core/Maths/math.axis";
import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Scene } from "@babylonjs/core/scene";
import type { evaluateReception } from "../../../domain/signal/reception";
import type { SearchState } from "../../../domain/signal/search";
import { createGrid, createSourceDirections, radians } from "./radarGeometry";
import { createMarkerProjector } from "./radarProjection";
import { createReading } from "./radarReading";

export interface MarkerPosition {
  index: number;
  x: number;
  y: number;
}

export interface ActiveMarker extends MarkerPosition {
  directionalStrength: number;
}

export interface RadarReading {
  azimuth: string;
  elevation: string;
  strongestDirectionalStrength: number;
  directionalStrengths: number[];
  lockedIndex: number | null;
  activeMarkers: ActiveMarker[];
  foundMarkers: MarkerPosition[];
}

export function createRadar(
  canvas: HTMLCanvasElement,
) {
  const engine = new Engine(canvas, true);
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.012, 0.047, 0.027, 1);
  const camera = new FreeCamera("antenna", Vector3.Zero(), scene);
  camera.fov = 100 * radians;
  camera.minZ = 0.1;
  camera.maxZ = 100;

  createGrid(scene);
  const directions = createSourceDirections();
  const projectMarkers = createMarkerProjector(canvas, engine, scene, camera, directions);
  const resize = () => {
    engine.resize();
  };
  window.addEventListener("resize", resize);
  resize();
  const render = (state: SearchState, { angles, signals }: ReturnType<typeof evaluateReception>): RadarReading => {
    camera.rotation.y = state.yaw;
    camera.rotation.x = -state.pitch;
    camera.computeWorldMatrix();
    const forward = camera.getDirection(Axis.Z);
    scene.render();
    const markers = projectMarkers(forward, angles, signals.strengths, state.foundIndices);
    return createReading(state.yaw, state.pitch, signals, markers);
  };
  const dispose = () => {
    window.removeEventListener("resize", resize);
    scene.dispose();
    engine.dispose();
  };
  return { engine, render, dispose };
}
