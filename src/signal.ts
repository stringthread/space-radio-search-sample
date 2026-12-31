const frequencyLimit = 2 * Math.SQRT2;
const frequencyScale = Math.PI / (2 * Math.log(frequencyLimit));

export function signalStrength(angle: number, frequency: number, sourceFrequency: number): number {
  const ratio = frequency / sourceFrequency;
  if (angle >= Math.PI / 2 || ratio <= 1 / frequencyLimit || ratio >= frequencyLimit) return 0;
  const frequencyDistance = Math.abs(Math.log(ratio));
  return Math.max(0, Math.cos(angle)) * Math.max(0, Math.cos(frequencyDistance * frequencyScale));
}
