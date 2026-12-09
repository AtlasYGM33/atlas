import assert from "node:assert/strict";
import test from "node:test";

import { currentUTCDate, getTimelineMarks } from "./civic.ts";

test("currentUTCDate uses the UTC calendar date", () => {
  assert.equal(currentUTCDate(new Date("2026-12-09T00:15:00.000Z")), "2026-12-09");
  assert.equal(currentUTCDate(new Date("2026-12-08T23:59:59.000Z")), "2026-12-08");
});

test("timeline TODAY marker is generated from the supplied runtime date", () => {
  const marks = getTimelineMarks("2026-12-09");
  assert.deepEqual(marks.at(-1), { iso: "2026-12-09", label: "TODAY" });
  assert.equal(marks.some((mark) => mark.iso === "2026-11-04" && mark.label === "TODAY"), false);
});
