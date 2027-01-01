import assert from "node:assert/strict";
import test from "node:test";
import { nextSearchIndex } from "./search-navigation.ts";

test("search selection starts at the appropriate end and wraps", () => {
  assert.equal(nextSearchIndex(-1, 3, 1), 0);
  assert.equal(nextSearchIndex(-1, 3, -1), 2);
  assert.equal(nextSearchIndex(2, 3, 1), 0);
  assert.equal(nextSearchIndex(0, 3, -1), 2);
  assert.equal(nextSearchIndex(0, 0, 1), -1);
});
