import test from "node:test";
import assert from "node:assert/strict";
import {
  WHEEL_ORDER, POCKETS, SECTOR, payoutFor, settle, addBet, drawPocket, targetRotation, numColor,
} from "../src/engine.js";

test("wheel has 37 unique pockets 0-36", () => {
  assert.equal(POCKETS, 37);
  assert.deepEqual([...WHEEL_ORDER].sort((a, b) => a - b), [...Array(37).keys()]);
});

test("18 red, 18 black, 1 green", () => {
  const c = { red: 0, black: 0, green: 0 };
  for (let n = 0; n <= 36; n++) c[numColor(n)]++;
  assert.deepEqual(c, { red: 18, black: 18, green: 1 });
});

test("every bet type has EV of -1/37 per unit", () => {
  const types = [["straight", 17], ["red"], ["black"], ["odd"], ["even"], ["low"], ["high"],
    ["dozen1"], ["dozen2"], ["dozen3"], ["col1"], ["col2"], ["col3"]];
  for (const [type, value = null] of types) {
    let net = 0;
    for (let r = 0; r <= 36; r++) net += payoutFor({ type, value, amount: 1 }, r);
    assert.equal(net, -1, `${type} net over all pockets`);
  }
});

test("zero loses every outside bet", () => {
  for (const type of ["red", "black", "odd", "even", "low", "high", "dozen1", "col1", "col2", "col3"]) {
    assert.equal(payoutFor({ type, value: null }, 0), -1, type);
  }
  assert.equal(payoutFor({ type: "straight", value: 0 }, 0), 35);
});

test("settle returns stake + winnings", () => {
  const bets = [{ type: "straight", value: 7, amount: 10 }, { type: "black", value: null, amount: 5 }];
  const s = settle(bets, 7); // 7 is red
  assert.equal(s.wagered, 15);
  assert.equal(s.returned, 360);
  assert.equal(s.net, 345);
});

test("addBet merges identical spots and normalises outside values", () => {
  let b = addBet([], "red", 99, 5);
  b = addBet(b, "red", null, 5);
  b = addBet(b, "straight", 3, 1);
  assert.deepEqual(b, [{ type: "red", value: null, amount: 10 }, { type: "straight", value: 3, amount: 1 }]);
  assert.throws(() => addBet([], "split", 1, 1));
});

test("drawPocket is uniform over rng range and never out of bounds", () => {
  const seen = new Set();
  for (let i = 0; i < 37; i++) seen.add(drawPocket(() => (i + 0.5) / 37));
  assert.equal(seen.size, 37);
  assert.equal(drawPocket(() => 0.9999999999), WHEEL_ORDER[36]);
});

test("targetRotation lands the result under the top pointer", () => {
  for (const result of WHEEL_ORDER) {
    for (const current of [0, 1234.5, -400]) {
      const rot = targetRotation(current, result, () => 0.5); // zero jitter
      assert.ok(rot > current, "spins forward");
      // pocket at index i sits at i*SECTOR clockwise from top; after rotating by rot it is at i*SECTOR + rot
      const at = (((WHEEL_ORDER.indexOf(result) * SECTOR + rot) % 360) + 360) % 360;
      assert.ok(at < 1e-6 || 360 - at < 1e-6, `result ${result} at ${at}`);
    }
  }
});
