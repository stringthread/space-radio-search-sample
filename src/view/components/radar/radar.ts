import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { Engine } from "@babylonjs/core/Engines/engine";
import { Axis } from "@babylonjs/core/Maths/math.axis";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateLineSystem } from "@babylonjs/core/Meshes/Builders/linesBuilder";
import { Scene } from "@babylonjs/core/scene";
import { evaluateSignals, isMarkerInRange } from "../../../domain/signal/signal";
import type { SearchPhase } from "../../../domain/signal/search";
import { SOURCES } from "../../../domain/source/sources";

const radians = Math.PI / 180;
const radius = 80;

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

  const lines: Vector3[][] = [];
  for (let latitude = -75; latitude <= 75; latitude += 15) {
    const points: Vector3[] = [];
    for (let i = 0; i <= 144; i++) {
      const longitude = i * Math.PI * 2 / 144;
      points.push(new Vector3(
        radius * Math.cos(latitude * radians) * Math.sin(longitude),
        radius * Math.sin(latitude * radians),
        radius * Math.cos(latitude * radians) * Math.cos(longitude),
      ));
    }
    lines.push(points);
  }
  for (let longitude = 0; longitude < 360; longitude += 15) {
    const points: Vector3[] = [];
    for (let i = 0; i <= 72; i++) {
      const latitude = -Math.PI / 2 + i * Math.PI / 72;
      points.push(new Vector3(
        radius * Math.cos(latitude) * Math.sin(longitude * radians),
        radius * Math.sin(latitude),
        radius * Math.cos(latitude) * Math.cos(longitude * radians),
      ));
    }
    lines.push(points);
  }
  const grid = CreateLineSystem("azimuthal-grid", { lines }, scene);
  grid.color = new Color3(0.19, 0.46, 0.28);
  grid.alpha = 0.55;
  const directions = SOURCES.map(({ azimuth, elevation }) => new Vector3(
    Math.sin(azimuth * radians) * Math.cos(elevation * radians),
    Math.sin(elevation * radians),
    Math.cos(azimuth * radians) * Math.cos(elevation * radians),
  ));
  const identity = Matrix.Identity();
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
    const angles = directions.map((target) =>
      Math.acos(Math.max(-1, Math.min(1, Vector3.Dot(forward, target)))));
    const signals = evaluateSignals(SOURCES.map((source, index) => ({
      angle: angles[index],
      frequency: source.frequency,
      found: state.phase !== "searching" || state.foundIndices.includes(index),
    })), state.frequency);
    scene.render();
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
      if (signals.strengths[i] <= 0 || !isMarkerInRange(angles[i])) continue;
      const marker = project(i);
      if (marker) activeMarkers.push({ ...marker, directionalStrength: signals.strengths[i] });
    }
    const foundMarkers: MarkerPosition[] = [];
    for (const index of state.foundIndices) {
      const marker = project(index);
      if (marker) foundMarkers.push(marker);
    }
    const azimuthDegrees = ((state.yaw / radians % 360) + 360) % 360;
    const elevationDegrees = state.pitch / radians;
    onReading({
      azimuth: azimuthDegrees.toFixed(1).padStart(5, "0"),
      elevation: `${elevationDegrees < 0 ? "-" : "+"}${Math.abs(elevationDegrees).toFixed(1).padStart(4, "0")}`,
      strongestDirectionalStrength: signals.strength,
      directionalStrengths: signals.strengths,
      lockedIndex: signals.lockedIndex,
      activeMarkers,
      foundMarkers,
    });
  });
  return () => {
    window.removeEventListener("resize", resize);
    engine.stopRenderLoop();
    scene.dispose();
    engine.dispose();
  };
}
