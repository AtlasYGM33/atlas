/** Consistent person-first party label for civic officeholders and candidates. */
const PARTY_CODE: Record<string, string> = {
  D: "D",
  DEM: "D",
  DEMOCRAT: "D",
  DEMOCRATIC: "D",
  R: "R",
  REP: "R",
  REPUBLICAN: "R",
  I: "I",
  IND: "I",
  INDEPENDENT: "I",
};

export function personPartyLabel(name: string, party: string | null | undefined, jurisdiction: string): string {
  const code = party ? PARTY_CODE[party.trim().toUpperCase()] ?? party.trim().toUpperCase() : "";
  return code ? `${name} [${code}-${jurisdiction}]` : name;
}
