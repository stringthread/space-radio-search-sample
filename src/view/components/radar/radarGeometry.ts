import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateLineSystem } from "@babylonjs/core/Meshes/Builders/linesBuilder";
import type { Scene } from "@babylonjs/core/scene";
import { SOURCES } from "../../../domain/source/sources";

export const radians = Math.PI / 180;
export const radius = 80;

export function createGrid(scene: Scene): void {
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
}

export function createSourceDirections(): Vector3[] {
  return SOURCES.map(({ azimuth, elevation }) => new Vector3(
    Math.sin(azimuth * radians) * Math.cos(elevation * radians),
    Math.sin(elevation * radians),
    Math.cos(azimuth * radians) * Math.cos(elevation * radians),
  ));
}
