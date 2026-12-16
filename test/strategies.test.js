import test from "node:test";
import assert from "node:assert/strict";
import { STRATEGIES } from "../src/strategies.js";

test("strategies tab has unique, described entries", () => {
  assert.ok(STRATEGIES.length >= 5);
  const names = STRATEGIES.map((s) => s.name);
  assert.equal(new Set(names).size, names.length);
  for (const s of STRATEGIES) assert.ok(s.name && s.desc.length > 40, s.name);
});
