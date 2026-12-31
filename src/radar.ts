import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { Engine } from "@babylonjs/core/Engines/engine";
import { Axis } from "@babylonjs/core/Maths/math.axis";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateLineSystem } from "@babylonjs/core/Meshes/Builders/linesBuilder";
import { Scene } from "@babylonjs/core/scene";
import { directionalStrength, signalStrength } from "./signal";
import { SOURCES } from "./sources";

const radians = Math.PI / 180;
const radius = 80;

export interface RadarState {
  yaw: number;
  pitch: number;
  frequency: number;
  targetIndex: number;
  foundCount: number;
  phase: "idle" | "searching" | "found" | "clear";
}

export interface MarkerPosition {
  index: number;
  x: number;
  y: number;
}

export interface RadarReading {
  azimuth: string;
  elevation: string;
  strength: number;
  locked: boolean;
  activeMarker: MarkerPosition | null;
  foundMarkers: MarkerPosition[];
}

export function createRadar(
  canvas: HTMLCanvasElement,
  state: RadarState,
  onReading: (reading: RadarReading, directionStrength: number) => void,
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
    const target = directions[state.targetIndex];
    const source = SOURCES[state.targetIndex];
    if (!target || !source) return;
    const angle = Math.acos(Math.max(-1, Math.min(1, Vector3.Dot(forward, target))));
    const strength = state.phase === "searching" ? signalStrength(angle, state.frequency, source.frequency) : 0;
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
    const foundMarkers: MarkerPosition[] = [];
    for (let i = 0; i < state.foundCount; i++) {
      const marker = project(i);
      if (marker) foundMarkers.push(marker);
    }
    const azimuthDegrees = ((state.yaw / radians % 360) + 360) % 360;
    const elevationDegrees = state.pitch / radians;
    onReading({
      azimuth: azimuthDegrees.toFixed(1).padStart(5, "0"),
      elevation: `${elevationDegrees < 0 ? "-" : "+"}${Math.abs(elevationDegrees).toFixed(1).padStart(4, "0")}`,
      strength,
      locked: state.phase === "searching" && angle <= 3 * radians && state.frequency === source.frequency,
      activeMarker: strength > 0 && angle <= 3 * radians ? project(state.targetIndex) : null,
      foundMarkers,
    }, state.phase === "searching" ? directionalStrength(angle) : 0);
  });
  return () => {
    window.removeEventListener("resize", resize);
    engine.stopRenderLoop();
    scene.dispose();
    engine.dispose();
  };
}
