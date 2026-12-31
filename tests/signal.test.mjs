import assert from "node:assert/strict";
import test from "node:test";
import { canDiscover, directionalStrength, markerFrequencyStrength } from "../src/signal.ts";

test("directional strength follows the cosine attenuation curve", () => {
  assert.equal(directionalStrength(0), 1);
  assert.ok(Math.abs(directionalStrength(Math.PI / 4) - 0.25) < 0.0002);
  assert.ok(directionalStrength(Math.PI / 2) < 1e-12);
  assert.equal(directionalStrength(Math.PI), 0);
});

test("active marker strength follows a Gaussian frequency response", () => {
  assert.equal(markerFrequencyStrength(0), 1);
  assert.ok(Math.abs(markerFrequencyStrength(20) - Math.exp(-0.5)) < 1e-12);
  assert.equal(markerFrequencyStrength(-20), markerFrequencyStrength(20));
  assert.ok(markerFrequencyStrength(100) < 0.00001);
});

test("discovery requires an exact frequency and direction within half a degree", () => {
  assert.equal(canDiscover(Math.PI / 360, 635, 635), true);
  assert.equal(canDiscover(Math.PI / 360 + 1e-6, 635, 635), false);
  assert.equal(canDiscover(0, 630, 635), false);
});
