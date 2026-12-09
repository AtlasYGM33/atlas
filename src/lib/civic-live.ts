import { createServerFn } from "@tanstack/react-start";
import {
  ARCHIVE_CUTOFF,
  observedNotes,
  returnsHeadline,
  returnsPhase,
  type LiveNote,
  type ReturnsPhase,
} from "@/data/civic";

export type LivePulse = {
  now: string;
  asOf: string;
  cutoff: string;
  phase: ReturnsPhase;
  headline: string;
  observed: LiveNote[];
};

export const getLivePulse = createServerFn({ method: "GET" }).handler(async (): Promise<LivePulse> => {
  const now = new Date();
  const asOf = now.toISOString().slice(0, 10);
  return {
    now: now.toISOString(),
    asOf,
    cutoff: ARCHIVE_CUTOFF,
    phase: returnsPhase(asOf),
    headline: returnsHeadline(asOf),
    observed: observedNotes(asOf),
  };
});
