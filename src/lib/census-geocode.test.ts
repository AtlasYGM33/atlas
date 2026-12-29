import assert from "node:assert/strict";
import test from "node:test";
import { CensusGeocoderUnavailableError, lookupCensus } from "./census-geocode.ts";

test("a successful Census response with no match is a not-found result", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ result: { addressMatches: [] } }));
  try {
    assert.equal(await lookupCensus({ address: "123 Main Street, Springfield" }), null);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("an unsuccessful Census response is an availability error", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response("", { status: 503 });
  try {
    await assert.rejects(
      lookupCensus({ address: "123 Main Street, Springfield" }),
      CensusGeocoderUnavailableError,
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
