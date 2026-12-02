import type { Official, RegistryEntry, Venue } from "./cricket-types";

// ─── GCS base ─────────────────────────────────────────────────────────────────
export const GCS_BASE = "https://storage.googleapis.com/monarqlabs-gemini-workspace";

// Contract rule #1: never derive image URLs from IDs — always use these helpers
export const playerImageUrl = (sm_id: number) => `${GCS_BASE}/cricket/images/players/${sm_id}.png`;
export const teamImageUrl = (sm_id: number) => `${GCS_BASE}/cricket/images/teams/${sm_id}.png`;
// Venue images are JPEG bytes despite .jpg extension
export const venueImageUrl = (sm_id: number) => `${GCS_BASE}/cricket/images/venues/${sm_id}.jpg`;

// ─── Delivery (balls[] shape) ─────────────────────────────────────────────────
export type Delivery = {
  id: number;
  fixture_id: number;
  ball: number;
  bowler_id: number;
  batsman_id: number;
  batsman_one_on_creeze_id: number; // W6: source typo — kept
  batsman?: string;
  bowler?: string;
  score: {
    runs: number;
    four: boolean;
    six: boolean;
    bye: number;
    leg_bye: number;
    noball: number;
    wide: number;
    out: boolean;
    name?: string;
  };
};

// ─── Partnership ──────────────────────────────────────────────────────────────
export type Partnership = {
  id: number;
  fixture_id: number;
  batsman_one_id: number;
  batsman_two_id: number;
  batsman_one: { name: string; runs: number; balls: number };
  batsman_two: { name: string; runs: number; balls: number };
  total: number;
  balls: number;
  wicket: number;
};

// ─── Mock deliveries and partnerships (BAN-context) ───────────────────────────
export const mockDeliveries: Delivery[] = [
  { id: 1,  fixture_id: 9001, ball: 4.1, bowler_id: 601, batsman_id: 256,  batsman_one_on_creeze_id: 256,  score: { runs: 0, four: false, six: false, bye: 0, leg_bye: 0, noball: 0, wide: 0, out: false } },
  { id: 2,  fixture_id: 9001, ball: 4.2, bowler_id: 601, batsman_id: 256,  batsman_one_on_creeze_id: 256,  score: { runs: 4, four: true,  six: false, bye: 0, leg_bye: 0, noball: 0, wide: 0, out: false } },
  { id: 3,  fixture_id: 9001, ball: 4.3, bowler_id: 601, batsman_id: 256,  batsman_one_on_creeze_id: 256,  score: { runs: 1, four: false, six: false, bye: 0, leg_bye: 0, noball: 0, wide: 0, out: false } },
  { id: 4,  fixture_id: 9001, ball: 4.4, bowler_id: 601, batsman_id: 1234, batsman_one_on_creeze_id: 1234, score: { runs: 0, four: false, six: false, bye: 0, leg_bye: 0, noball: 0, wide: 0, out: false } },
  { id: 5,  fixture_id: 9001, ball: 4.5, bowler_id: 601, batsman_id: 1234, batsman_one_on_creeze_id: 1234, score: { runs: 1, four: false, six: false, bye: 0, leg_bye: 0, noball: 0, wide: 1, out: false } },
  { id: 6,  fixture_id: 9001, ball: 4.6, bowler_id: 601, batsman_id: 1234, batsman_one_on_creeze_id: 1234, score: { runs: 6, four: false, six: true,  bye: 0, leg_bye: 0, noball: 0, wide: 0, out: false } },
  { id: 7,  fixture_id: 9001, ball: 5.1, bowler_id: 602, batsman_id: 256,  batsman_one_on_creeze_id: 256,  score: { runs: 0, four: false, six: false, bye: 0, leg_bye: 0, noball: 0, wide: 0, out: false } },
  { id: 8,  fixture_id: 9001, ball: 5.2, bowler_id: 602, batsman_id: 256,  batsman_one_on_creeze_id: 256,  score: { runs: 2, four: false, six: false, bye: 0, leg_bye: 0, noball: 0, wide: 0, out: false } },
  { id: 9,  fixture_id: 9001, ball: 5.3, bowler_id: 602, batsman_id: 256,  batsman_one_on_creeze_id: 256,  score: { runs: 0, four: false, six: false, bye: 0, leg_bye: 0, noball: 0, wide: 0, out: true, name: "c Mushfiqur b Mustafizur" } },
  { id: 10, fixture_id: 9001, ball: 5.4, bowler_id: 602, batsman_id: 258,  batsman_one_on_creeze_id: 258,  score: { runs: 0, four: false, six: false, bye: 0, leg_bye: 0, noball: 0, wide: 0, out: false } },
  { id: 11, fixture_id: 9001, ball: 5.5, bowler_id: 602, batsman_id: 258,  batsman_one_on_creeze_id: 258,  score: { runs: 1, four: false, six: false, bye: 0, leg_bye: 0, noball: 1, wide: 0, out: false } },
  { id: 12, fixture_id: 9001, ball: 5.6, bowler_id: 602, batsman_id: 258,  batsman_one_on_creeze_id: 258,  score: { runs: 4, four: true,  six: false, bye: 0, leg_bye: 0, noball: 0, wide: 0, out: false } },
];

export const mockPartnerships: Partnership[] = [
  { id: 1, fixture_id: 9001, batsman_one_id: 256,  batsman_two_id: 1234, batsman_one: { name: "Tamim Iqbal",     runs: 52, balls: 48 }, batsman_two: { name: "Liton Das",        runs: 38, balls: 32 }, total: 90, balls: 80, wicket: 1 },
  { id: 2, fixture_id: 9001, batsman_one_id: 1234, batsman_two_id: 258,  batsman_one: { name: "Liton Das",       runs: 21, balls: 18 }, batsman_two: { name: "Shakib Al Hasan",  runs: 45, balls: 36 }, total: 66, balls: 54, wicket: 2 },
  { id: 3, fixture_id: 9001, batsman_one_id: 258,  batsman_two_id: 259,  batsman_one: { name: "Shakib Al Hasan", runs: 27, balls: 22 }, batsman_two: { name: "Mushfiqur Rahim", runs: 12, balls: 14 }, total: 39, balls: 36, wicket: 3 },
];

// ─── Mock venues — BAN first ───────────────────────────────────────────────────
export const mockVenues: Venue[] = [
  { id: 131, name: "Shere Bangla National Stadium", city: "Dhaka", country_id: 18, capacity: 36000, floodlight: true, image_path: venueImageUrl(131), pitch: "Slow, low; spin dominates from the second innings", ends: "Pavilion End / City End", opened: 2006 },
  { id: 132, name: "Zahur Ahmed Chowdhury Stadium", city: "Chittagong", country_id: 18, capacity: 20000, floodlight: true, image_path: venueImageUrl(132), pitch: "True bounce early, turn on days four and five", ends: "Chittagong End / Hill End", opened: 2004 },
  { id: 133, name: "Sylhet International Cricket Stadium", city: "Sylhet", country_id: 18, capacity: 18500, floodlight: true, image_path: venueImageUrl(133), pitch: "Fresh grass cover, seam friendly", ends: "Pavilion End / Hill End", opened: 2013 },
  { id: 201, name: "Kennington Oval", city: "London", country_id: 1, capacity: 27500, floodlight: true, image_path: venueImageUrl(201), pitch: "Hard, true bounce; spin from day four", ends: "Pavilion End / Vauxhall End", opened: 1845 },
  { id: 202, name: "Adelaide Oval", city: "Adelaide", country_id: 3, capacity: 53500, floodlight: true, image_path: venueImageUrl(202), pitch: "Even carry, square boundaries reward drives", ends: "River End / Cathedral End", opened: 1871 },
  { id: 203, name: "Trent Bridge", city: "Nottingham", country_id: 1, capacity: 17500, floodlight: false, image_path: null, pitch: "Seam friendly under cloud cover", ends: "Radcliffe Road End / Pavilion End", opened: 1841 }, // W13: image absent at source
  { id: 204, name: "R. Premadasa Stadium", city: "Colombo", country_id: 6, capacity: null, floodlight: true, image_path: venueImageUrl(204), pitch: "Slow, low; heavy dew in the second innings", ends: "Khettarama End / Scoreboard End" }, // W13: capacity null = normal
];

// ─── Mock officials ────────────────────────────────────────────────────────────
export const mockOfficials: Official[] = [
  { id: 31, fullname: "Richard Illingworth", firstname: "Richard", lastname: "Illingworth", country_id: 1 },
  { id: 32, fullname: "Kumar Dharmasena", firstname: "Kumar", lastname: "Dharmasena", country_id: 6 },
  { id: 33, fullname: "Nitin Menon", firstname: "Nitin", lastname: "Menon", country_id: 2 },
  { id: 34, fullname: "Gazi Sohel", firstname: "Gazi", lastname: "Sohel", country_id: 18 },
  { id: 37, fullname: "Sharfuddoula", firstname: "Sharfuddoula", lastname: "Ibne Shahid", country_id: 18 }, // W8: TV umpire
];

export const officialById = (id: number | null | undefined) =>
  id == null ? undefined : mockOfficials.find((o) => o.id === id);

// ─── ID registry mock (representative BAN-first entries) ─────────────────────
// Real registry: cricket/meta/id_registry.json (~25,900 entries)
// Canonical ID format MUST use colon-slug: "player:tamim-iqbal" NOT "player-101"
export const mockRegistry: RegistryEntry[] = [
  { canonical_id: "player:tamim-iqbal", name: "Tamim Iqbal", ids: { sportmonks: 256 }, collided: false, entity: "player" },
  { canonical_id: "player:shakib-al-hasan", name: "Shakib Al Hasan", ids: { sportmonks: 258 }, collided: false, entity: "player" },
  { canonical_id: "player:mushfiqur-rahim", name: "Mushfiqur Rahim", ids: { sportmonks: 259 }, collided: false, entity: "player" },
  { canonical_id: "player:mahmudullah", name: "Mahmudullah", ids: { sportmonks: 261 }, collided: false, entity: "player" },
  { canonical_id: "player:liton-das", name: "Liton Das", ids: { sportmonks: 1234 }, collided: false, entity: "player" },
  { canonical_id: "player:mustafizur-rahman", name: "Mustafizur Rahman", ids: { sportmonks: 4152 }, collided: false, entity: "player" },
  { canonical_id: "player:hasan-ali-2", name: "Hasan Ali", ids: { sportmonks: 5001 }, collided: true, entity: "player" },
  { canonical_id: "team:BAN", name: "Bangladesh", ids: { sportmonks: 18 }, collided: false, entity: "team" },
  { canonical_id: "team:IND", name: "India", ids: { sportmonks: 2 }, collided: false, entity: "team" },
  { canonical_id: "team:PAK", name: "Pakistan", ids: { sportmonks: 8 }, collided: false, entity: "team" },
  { canonical_id: "team:ENG", name: "England", ids: { sportmonks: 1 }, collided: false, entity: "team" },
  { canonical_id: "team:AUS", name: "Australia", ids: { sportmonks: 3 }, collided: false, entity: "team" },
  { canonical_id: "team:NZ", name: "New Zealand", ids: { sportmonks: 5 }, collided: false, entity: "team" },
  { canonical_id: "team:SA", name: "South Africa", ids: { sportmonks: 4 }, collided: false, entity: "team" },
  { canonical_id: "team:SL", name: "Sri Lanka", ids: { sportmonks: 6 }, collided: false, entity: "team" },
  { canonical_id: "team:WI", name: "West Indies", ids: { sportmonks: 7 }, collided: false, entity: "team" },
  { canonical_id: "team:ZIM", name: "Zimbabwe", ids: { sportmonks: 9 }, collided: false, entity: "team" },
  { canonical_id: "team:AFG", name: "Afghanistan", ids: { sportmonks: 10 }, collided: false, entity: "team" },
  { canonical_id: "team:IRE", name: "Ireland", ids: { sportmonks: 11 }, collided: false, entity: "team" },
  { canonical_id: "venue:shere-bangla-national-stadium", name: "Shere Bangla National Stadium", ids: { sportmonks: 131 }, collided: false, entity: "venue" },
  { canonical_id: "venue:zahur-ahmed-chowdhury-stadium", name: "Zahur Ahmed Chowdhury Stadium", ids: { sportmonks: 132 }, collided: false, entity: "venue" },
  { canonical_id: "venue:sylhet-international-cricket-stadium", name: "Sylhet International Cricket Stadium", ids: { sportmonks: 133 }, collided: false, entity: "venue" },
  { canonical_id: "official:sharfuddoula", name: "Sharfuddoula", ids: { sportmonks: 37 }, collided: false, entity: "official" },
];

// "player:tamim-iqbal" → "tamim-iqbal"  (use for URL routing)
export const canonicalSlug = (canonical_id: string) => canonical_id.split(":")[1] ?? canonical_id;

// ("player", "tamim-iqbal") → "player:tamim-iqbal"
export const toCanonical = (entity: string, slug: string) => `${entity}:${slug}`;

export const registryByCanonical = (id: string) => mockRegistry.find((e) => e.canonical_id === id);
export const smIdFor = (canonical_id: string): number | undefined =>
  registryByCanonical(canonical_id)?.ids.sportmonks;

// collided canonical ids carry a numeric suffix, e.g. "player:hasan-ali-2"
export const collisionSuffix = (id: string) => id.match(/-(\d+)$/)?.[0] ?? "";

// ─── data_warnings / gaps (keys = canonical slug format) ─────────────────────
export const dataWarnings: Record<string, string[]> = {
  "player:shakib-al-hasan": ["W2 · career[] empty for 2026 season"],
  "player:mahmudullah": ["W3 · career absent at source — cricsheet backfill pending"],
  "venue:zahur-ahmed-chowdhury-stadium": ["W13 · capacity null → display N/A"],
};

export const dataGaps: Record<string, string[]> = {
  "player:mahmudullah": ["No Test/ODI/T20I rows at source — cricsheet pending"],
};

export const healthFor = (key: string) => ({
  warnings: dataWarnings[key] ?? [],
  gaps: dataGaps[key] ?? [],
});

export const oversOf = (list: Delivery[]) => {
  const map = new Map<number, Delivery[]>();
  list.forEach((b) => {
    const over = Math.floor(b.ball);
    map.set(over, [...(map.get(over) ?? []), b]);
  });
  return [...map.entries()].sort((a, b) => b[0] - a[0]);
};

// ─── Presentation lookups (derived reference data, not raw GCS silos) ────────
export const countries: Record<number, { name: string; flag: string; continent_id: number }> = {
  1: { name: "England", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", continent_id: 3 },
  2: { name: "India", flag: "🇮🇳", continent_id: 2 },
  3: { name: "Australia", flag: "🇦🇺", continent_id: 5 },
  4: { name: "South Africa", flag: "🇿🇦", continent_id: 1 },
  5: { name: "United States", flag: "🇺🇸", continent_id: 4 },
  6: { name: "Sri Lanka", flag: "🇱🇰", continent_id: 2 },
  8: { name: "Pakistan", flag: "🇵🇰", continent_id: 2 },
  18: { name: "Bangladesh", flag: "🇧🇩", continent_id: 2 },
};

export const continents = [
  { id: 1, name: "Africa" },
  { id: 2, name: "Asia" },
  { id: 3, name: "Europe" },
  { id: 4, name: "North America" },
  { id: 5, name: "Oceania" },
];

export const seasons = [
  { id: 2026, name: "2026" },
  { id: 2025, name: "2025/2026" },
  { id: 2024, name: "2024/2025" },
];

export const stages = [
  { id: 11, name: "Group Stage" },
  { id: 12, name: "Super Eights" },
  { id: 13, name: "Semi-Final" },
  { id: 14, name: "Final" },
];

export const officialRoleLabels = {
  firstumpire_id: "1st Umpire",
  secondumpire_id: "2nd Umpire",
  tvumpire_id: "TV Umpire",
  referee_id: "Match Referee",
} as const;

export type OfficialRole = keyof typeof officialRoleLabels;

// Fixture → official appointments, mirrored from the fixture records.
export const fixtureOfficials: Record<
  number,
  Record<OfficialRole, number | null>
> = {
  9001: { firstumpire_id: 34, secondumpire_id: 33, tvumpire_id: 37, referee_id: 31 },
  9002: { firstumpire_id: 31, secondumpire_id: 32, tvumpire_id: 33, referee_id: 34 },
  9003: { firstumpire_id: null, secondumpire_id: null, tvumpire_id: null, referee_id: null },
};

export function rolesForOfficial(id: number) {
  const out: { role: OfficialRole; fixture_id: number }[] = [];
  for (const [fid, rec] of Object.entries(fixtureOfficials)) {
    (Object.keys(officialRoleLabels) as OfficialRole[]).forEach((role) => {
      if (rec[role] === id) out.push({ role, fixture_id: Number(fid) });
    });
  }
  return out;
}

// Display names for ball-by-ball participants (batsman_id / bowler_id).
export const ballPlayers: Record<number, string> = {
  256: "Tamim Iqbal",
  258: "Shakib Al Hasan",
  259: "Mushfiqur Rahim",
  1234: "Liton Das",
  601: "J Bumrah",
  602: "M Siraj",
  603: "R Jadeja",
};
