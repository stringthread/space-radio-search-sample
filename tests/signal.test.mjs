import assert from "node:assert/strict";
import test from "node:test";
import { canDiscover, directionalStrength, evaluateSignals, isMarkerInRange, markerFrequencyStrength, sourceStrength, strongestSourceStrength } from "../src/signal.ts";

test("directional strength follows the cosine attenuation curve", () => {
  assert.equal(directionalStrength(0), 1);
  assert.ok(Math.abs(directionalStrength(Math.PI / 4) - 0.25) < 0.0002);
  assert.ok(directionalStrength(Math.PI / 2) < 1e-12);
  assert.equal(directionalStrength(Math.PI), 0);
});

test("frequency response is flat within half an octave and Gaussian beyond it", () => {
  const source = 440;
  const edgeRatio = Math.sqrt(2);
  const sigmaRatio = 640 / 440;
  assert.equal(markerFrequencyStrength(source, source), 1);
  assert.equal(markerFrequencyStrength(source * edgeRatio, source), 1);
  assert.equal(markerFrequencyStrength(source / edgeRatio, source), 1);
  assert.ok(markerFrequencyStrength(source * 2 ** 0.501, source) < 1);
  const above = markerFrequencyStrength(source * edgeRatio * sigmaRatio, source);
  const below = markerFrequencyStrength(source / (edgeRatio * sigmaRatio), source);
  assert.ok(Math.abs(above - Math.exp(-0.5)) < 1e-12);
  assert.ok(Math.abs(below - above) < 1e-12);
  assert.ok(Math.abs(markerFrequencyStrength(880 * edgeRatio * sigmaRatio, 880) - above) < 1e-12);
});

test("active markers are visible within six degrees", () => {
  assert.equal(isMarkerInRange(Math.PI / 30), true);
  assert.equal(isMarkerInRange(Math.PI / 30 + 1e-6), false);
});

test("frequency attenuation applies to each source only while tuning", () => {
  const direction = directionalStrength(Math.PI / 4);
  assert.equal(sourceStrength(direction, 1000, 440, false), direction);
  assert.equal(sourceStrength(direction, 1000, 440, true), direction * markerFrequencyStrength(1000, 440));
  assert.equal(sourceStrength(direction, 440, 440, true), direction);
});

test("border strength uses the strongest source after tuning attenuation", () => {
  const signals = [{ strength: 1, frequency: 200 }, { strength: 0.6, frequency: 1000 }];
  assert.equal(strongestSourceStrength(signals, 1000, false), 1);
  assert.equal(strongestSourceStrength(signals, 1000, true), 0.6);
  assert.equal(strongestSourceStrength(signals, 200, true), sourceStrength(1, 200, 200, true));
  assert.equal(strongestSourceStrength([], 1000, true), 0);
});

test("multiple undiscovered sources are received and discovered independently", () => {
  const signals = [
    { angle: 0, frequency: 500, found: true },
    { angle: Math.PI / 6, frequency: 600, found: false },
    { angle: 0, frequency: 700, found: false },
  ];
  const result = evaluateSignals(signals, 700);
  assert.equal(result.strengths[0], 0);
  assert.ok(result.strengths[1] > 0);
  assert.equal(result.strengths[2], 1);
  assert.equal(result.strength, 1);
  assert.equal(result.lockedIndex, 2);
  assert.equal(evaluateSignals(signals, 500).lockedIndex, null);
});

test("discovery requires an exact frequency and direction within half a degree", () => {
  assert.equal(canDiscover(Math.PI / 360, 635, 635), true);
  assert.equal(canDiscover(Math.PI / 360 + 1e-6, 635, 635), false);
  assert.equal(canDiscover(0, 630, 635), false);
});
