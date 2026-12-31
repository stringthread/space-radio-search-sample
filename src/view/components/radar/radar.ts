import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { Engine } from "@babylonjs/core/Engines/engine";
import { Axis } from "@babylonjs/core/Maths/math.axis";
import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Scene } from "@babylonjs/core/scene";
import type { SearchPhase } from "../../../domain/signal/search";
import { createGrid, createSourceDirections, radians } from "./radarGeometry";
import { createMarkerProjector } from "./radarProjection";
import { createReading } from "./radarReading";
import { evaluateRadarSignals } from "./radarSignals";

export interface RadarState {
  yaw: number;
  pitch: number;
  frequency: number;
  foundIndices: number[];
  phase: SearchPhase;
}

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
  state: RadarState,
  onReading: (reading: RadarReading) => void,
): () => void {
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
  engine.runRenderLoop(() => {
    camera.rotation.y = state.yaw;
    camera.rotation.x = -state.pitch;
    camera.computeWorldMatrix();
    const forward = camera.getDirection(Axis.Z);
    const { angles, signals } = evaluateRadarSignals(forward, directions, state);
    scene.render();
    const markers = projectMarkers(forward, angles, signals.strengths, state.foundIndices);
    onReading(createReading(state.yaw, state.pitch, signals, markers));
  });
  return () => {
    window.removeEventListener("resize", resize);
    engine.stopRenderLoop();
    scene.dispose();
    engine.dispose();
  };
}
