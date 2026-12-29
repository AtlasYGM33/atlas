import assert from "node:assert/strict";
import test from "node:test";
import { nonOverlappingLabels } from "./map-labels.ts";

test("map labels suppress nearby labels and prefer selected jurisdictions", () => {
  const labels = [
    { id: "a", text: "Alpha County", x: 10, y: 10 },
    { id: "b", text: "Beta County", x: 12, y: 10 },
    { id: "c", text: "Far County", x: 120, y: 10 },
  ];

  assert.deepEqual(
    nonOverlappingLabels(labels, 10, ["b"]).map((label) => label.id),
    ["b", "c"],
  );
});

test("all county labels remain eligible when they do not collide", () => {
  const labels = [
    { id: "a", text: "Alpha", x: 0, y: 0 },
    { id: "b", text: "Beta", x: 100, y: 0 },
  ];

  assert.deepEqual(nonOverlappingLabels(labels, 8), labels);
});
