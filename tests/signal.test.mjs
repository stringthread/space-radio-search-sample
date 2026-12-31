import assert from "node:assert/strict";
import test from "node:test";
import { canDiscover, directionalStrength } from "../src/signal.ts";

test("directional strength follows the cosine attenuation curve", () => {
  assert.equal(directionalStrength(0), 1);
  assert.ok(Math.abs(directionalStrength(Math.PI / 4) - 0.25) < 0.0002);
  assert.ok(directionalStrength(Math.PI / 2) < 1e-12);
  assert.equal(directionalStrength(Math.PI), 0);
});

test("discovery requires an exact frequency and direction within half a degree", () => {
  assert.equal(canDiscover(Math.PI / 360, 635, 635), true);
  assert.equal(canDiscover(Math.PI / 360 + 1e-6, 635, 635), false);
  assert.equal(canDiscover(0, 630, 635), false);
});
