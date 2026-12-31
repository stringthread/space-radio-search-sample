// aLorenzが45°で約0.1になるように設定。
const directionalLambda = 20.7;
const markerFrequencySigma = Math.log2(1 + 200 / 440);
const markerFrequencyFlatWidth = 0.5;

export function directionalStrength(angle: number): number {
  const cosine = Math.cos(angle);
  const aLorenz = Math.max(0, cosine) / (1 + directionalLambda * (1 - cosine));
  const aPeak = Math.pow(2, -Math.pow(Math.abs(angle) / (Math.PI / 30), 1.5));
  return (aLorenz * 2) / 3 + aPeak / 3;
}

export function markerFrequencyStrength(
  frequency: number,
  sourceFrequency: number,
): number {
  const distance = Math.max(
    0,
    Math.abs(Math.log2(frequency / sourceFrequency)) - markerFrequencyFlatWidth,
  );
  return Math.exp(-0.5 * (distance / markerFrequencySigma) ** 2);
}

export function isMarkerInRange(angle: number): boolean {
  return angle <= Math.PI / 30;
}

export function sourceStrength(
  directionStrength: number,
  frequency: number,
  sourceFrequency: number,
  tuned: boolean,
): number {
  return (
    directionStrength *
    (tuned ? markerFrequencyStrength(frequency, sourceFrequency) : 1)
  );
}

export function strongestSourceStrength(
  signals: readonly { strength: number; frequency: number }[],
  frequency: number,
  tuned: boolean,
): number {
  return Math.max(
    0,
    ...signals.map((signal) =>
      sourceStrength(signal.strength, frequency, signal.frequency, tuned),
    ),
  );
}

export function canDiscover(
  angle: number,
  frequency: number,
  sourceFrequency: number,
): boolean {
  return angle <= Math.PI / 180 && frequency === sourceFrequency;
}

export function evaluateSignals(
  signals: readonly { angle: number; frequency: number; found: boolean }[],
  frequency: number,
): { strengths: number[]; strength: number; lockedIndex: number | null } {
  const strengths = signals.map((signal) =>
    signal.found ? 0 : directionalStrength(signal.angle),
  );
  const lockedIndex = signals.findIndex(
    (signal) =>
      !signal.found && canDiscover(signal.angle, frequency, signal.frequency),
  );
  return {
    strengths,
    strength: Math.max(0, ...strengths),
    lockedIndex: lockedIndex === -1 ? null : lockedIndex,
  };
}
