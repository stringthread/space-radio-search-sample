// 45°で振幅倍率が約0.25になるように設定。
const directionalLambda = 6.24;
const markerFrequencySigma = 100;

export function directionalStrength(angle: number): number {
  const cosine = Math.cos(angle);
  return Math.max(0, cosine) / (1 + directionalLambda * (1 - cosine));
}

export function markerFrequencyStrength(frequencyDifference: number): number {
  return Math.exp(-0.5 * (frequencyDifference / markerFrequencySigma) ** 2);
}

export function canDiscover(
  angle: number,
  frequency: number,
  sourceFrequency: number,
): boolean {
  return angle <= Math.PI / 360 && frequency === sourceFrequency;
}
