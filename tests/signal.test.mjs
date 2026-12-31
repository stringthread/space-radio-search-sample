import assert from "node:assert/strict";
import test from "node:test";
import { directionalStrength, signalStrength } from "../src/signal.ts";

test("directional strength depends only on direction", () => {
  assert.equal(directionalStrength(0), 1);
  assert.ok(Math.abs(directionalStrength(Math.PI / 3) - 0.5) < 1e-12);
  assert.equal(directionalStrength(Math.PI / 2), 0);
  assert.equal(directionalStrength(Math.PI), 0);
});

test("signal strength combines direction and logarithmic frequency attenuation", () => {
  const limit = 2 * Math.SQRT2;
  const halfway = 0.7 + 0.3 * Math.SQRT1_2;
  assert.equal(signalStrength(0, 500, 500), 1);
  assert.ok(Math.abs(signalStrength(Math.PI / 3, 500 * Math.sqrt(limit), 500) - halfway / 2) < 1e-12);
  assert.equal(signalStrength(Math.PI / 2, 500, 500), 0);
  assert.equal(signalStrength(Math.PI, 500, 500), 0);
  assert.ok(Math.abs(signalStrength(0, 500 / Math.sqrt(limit), 500) - halfway) < 1e-12);
});

test("frequency factor stays at 0.7 at and beyond both limits", () => {
  const limit = 2 * Math.SQRT2;
  for (const ratio of [1 / limit, 1 / (limit * 2), limit, limit * 2]) {
    assert.equal(signalStrength(0, ratio, 1), 0.7);
    assert.ok(Math.abs(signalStrength(Math.PI / 3, ratio, 1) - 0.35) < 1e-12);
  }
});
