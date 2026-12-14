import assert from "node:assert/strict";
import test from "node:test";

import { ENGINE_LEDGER } from "./civic.ts";
import { LEGISLATORS } from "./legislators.ts";

const at = (abbr: string, chamber: string, district: string) =>
  LEGISLATORS.filter((r) => r.abbr === abbr && r.chamber === chamber && r.district === district);

test("every HIGH roster row carries a verified date and an official page link", () => {
  const high = LEGISLATORS.filter((r) => r.confidence === "HIGH");
  assert.ok(high.length > 0);
  for (const r of high) {
    assert.match(r.verified ?? "", /^\d{4}-\d{2}-\d{2}$/, r.name);
    assert.ok(r.url.startsWith("https://"), r.name);
  }
  assert.equal(ENGINE_LEDGER.confirmed, high.length);
});

test("vacant seats have no roster row, so the map keeps its blank-seat pattern", () => {
  assert.equal(at("CA", "lower", "32").length, 0);
  for (const d of ["1", "31", "93"]) assert.equal(at("TN", "lower", d).length, 0);
});

test("California seats confirmed after the December 2026 organizing session", () => {
  assert.equal(at("CA", "lower", "72")[0]?.name, "Chris Kluwe");
  assert.equal(at("CA", "upper", "12")[0]?.name, "Nathan F. Magsig");
  assert.equal(at("CA", "upper", "10")[0]?.name, "Scott Sakakihara");
});

test("members-elect for Pennsylvania and Tennessee are not seated before their oaths", () => {
  assert.ok(at("PA", "lower", "195").length > 0);
  assert.ok(LEGISLATORS.filter((r) => r.abbr === "PA" || r.abbr === "TN").every((r) => r.verified !== "pending"));
});
