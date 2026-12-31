const frequencyLimit = 2 * Math.SQRT2;
const frequencyScale = Math.PI / (2 * Math.log(frequencyLimit));

export function directionalStrength(angle: number): number {
  return angle >= Math.PI / 2 ? 0 : Math.max(0, Math.cos(angle));
}

export function signalStrength(angle: number, frequency: number, sourceFrequency: number): number {
  const ratio = frequency / sourceFrequency;
  const frequencyDistance = Math.abs(Math.log(ratio));
  const frequencyFactor = ratio <= 1 / frequencyLimit || ratio >= frequencyLimit
    ? 0.7
    : 0.7 + 0.3 * Math.max(0, Math.cos(frequencyDistance * frequencyScale));
  return directionalStrength(angle) * frequencyFactor;
}
