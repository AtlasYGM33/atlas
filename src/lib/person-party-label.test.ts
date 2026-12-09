import assert from "node:assert/strict";
import test from "node:test";

import { personPartyLabel } from "./person-party-label.ts";

test("places the name before a normalized party and jurisdiction label", () => {
  assert.equal(personPartyLabel("Donald Trump", "R", "US"), "Donald Trump [R-US]");
  assert.equal(personPartyLabel("Joyce Beatty", "Democrat", "OH"), "Joyce Beatty [D-OH]");
  assert.equal(personPartyLabel("Alex Smith", "Republican", "TX"), "Alex Smith [R-TX]");
});

test("does not invent a party label when party is absent", () => {
  assert.equal(personPartyLabel("A nonpartisan judge", null, "US"), "A nonpartisan judge");
});
