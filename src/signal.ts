export function directionalStrength(angle: number): number {
  return angle >= Math.PI / 2 ? 0 : Math.max(0, Math.cos(angle));
}

export function canDiscover(angle: number, frequency: number, sourceFrequency: number): boolean {
  return angle <= Math.PI / 360 && frequency === sourceFrequency;
}
