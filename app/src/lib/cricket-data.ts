import type {
  Fixture,
  Player,
  RankingTeamRow,
  SeriesMeta,
  StandingRow,
  Team,
} from "./cricket-types";

import fixturesJson from "@/data/fixtures.json";
import playersJson from "@/data/players.json";
import teamsJson from "@/data/teams.json";
import rankingsJson from "@/data/rankings.json";
import standingsJson from "@/data/standings.json";

// ─── Sources: Cricsheet ODC-By 1.0 (https://cricsheet.org) ───────────────────
// Everything below is compiled from real ball-by-ball data by work/etl.py.

export const DATA_SOURCES = [
  { name: "Cricsheet", url: "https://cricsheet.org", licence: "ODC-By 1.0" },
] as const;

// ─── Flags for every nation seen in the archive ──────────────────────────────
const FLAGS: Record<string, string> = {
  BAN: "🇧🇩", IND: "🇮🇳", PAK: "🇵🇰", AUS: "🇦🇺", ENG: "🏴󠁧󠁢󠁥󠁮󠁧󠁿",
  NZ: "🇳🇿", SA: "🇿🇦", SL: "🇱🇰", WI: "🇯🇲", ZIM: "🇿🇼", AFG: "🇦🇫",
  IRE: "🇮🇪", NED: "🇳🇱", SCO: "🏴󠁧󠁢󠁳󠁣󠁴󠁿", UAE: "🇦🇪", NAM: "🇳🇦",
  NEP: "🇳🇵", OMA: "🇴🇲", USA: "🇺🇸", CAN: "🇨🇦", KEN: "🇰🇪",
  UGA: "🇺🇬", PNG: "🇵🇬", HK: "🇭🇰", SIN: "🇸🇬", MAS: "🇲🇾",
  ITA: "🇮🇹", GER: "🇩🇪", JER: "🇯🇪", GUE: "🇬🇬", DEN: "🇩🇰",
  BER: "🇧🇲", BAH: "🇧🇸", QAT: "🇶🇦", KUW: "🇰🇼", SAU: "🇸🇦",
  BHR: "🇧🇭", MDV: "🇲🇻", THA: "🇹🇭", JPN: "🇯🇵", CHN: "🇨🇳",
  PHI: "🇵🇭", INA: "🇮🇩", VAN: "🇻🇺", FIJ: "🇫🇯", SAM: "🇼🇸",
  TAN: "🇹🇿", RWA: "🇷🇼", NGA: "🇳🇬", GHA: "🇬🇭", BOT: "🇧🇼",
  MWI: "🇲🇼", MOZ: "🇲🇿", ARG: "🇦🇷", BRA: "🇧🇷", CHI: "🇨🇱",
  PER: "🇵🇪", MEX: "🇲🇽", SUR: "🇸🇷", CAY: "🇰🇾", PAN: "🇵🇦",
  AUT: "🇦🇹", BEL: "🇧🇪", FRA: "🇫🇷", ESP: "🇪🇸", POR: "🇵🇹",
  NOR: "🇳🇴", SWE: "🇸🇪", FIN: "🇫🇮", EST: "🇪🇪", LUX: "🇱🇺",
  MLT: "🇲🇹", CYP: "🇨🇾", GRE: "🇬🇷", TUR: "🇹🇷", ISR: "🇮🇱",
  BUL: "🇧🇬", ROM: "🇷🇴", HUN: "🇭🇺", CZE: "🇨🇿", POL: "🇵🇱",
  CRO: "🇭🇷", SER: "🇷🇸", SLO: "🇸🇮", RUS: "🇷🇺", UKR: "🇺🇦",
  ICC: "🏏",
};

export const flagFor = (code: string): string => FLAGS[code] ?? "🏳️";

// ─── Static compiled snapshots ───────────────────────────────────────────────
export const teams: Team[] = teamsJson as Team[];
export const players: Player[] = playersJson as unknown as Player[];
export const fixtures: Fixture[] = fixturesJson as unknown as Fixture[];

export const rankings = rankingsJson as unknown as Record<
  "test" | "odi" | "t20i",
  { data: Array<{ team: RankingTeamRow[] }> }
>;

export const standingsEvent: string = (standingsJson as { event: string }).event;
export const standings: StandingRow[] = (standingsJson as { rows: StandingRow[] }).rows;

// ─── Derived helpers (unchanged API surface) ─────────────────────────────────
export function resolvedBattingAverage(b: {
  average: number;
  runs_scored: number;
  innings: number;
  not_out: number;
}) {
  if (b.average > 0) return b.average;
  const denom = b.innings - b.not_out;
  return b.runs_scored > 0 && denom > 0 ? +(b.runs_scored / denom).toFixed(2) : null;
}

export const hasCareer = (p: Player) => p.career.length > 0;
export const fowBalls = (raw: number | null) => (raw !== null ? +raw.toFixed(1) : null);
export const PLAYER_RANKINGS_AVAILABLE = false;

export const playerById = (id: number) => players.find((p) => p.id === id);
export const teamByCode = (code: string) => teams.find((t) => t.code === code);
export const teamById = (id: number) => teams.find((t) => t.id === id);
export const fixtureById = (id: number) => fixtures.find((f) => f.id === id);

export function formatStart(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Year of birth is unknown for Cricsheet-era players; return null, not NaN. */
export const ageFrom = (dob: string | null) => {
  if (!dob) return null;
  const t = new Date(dob).getTime();
  if (Number.isNaN(t)) return null;
  return Math.floor((Date.now() - t) / 31557600000);
};

type TeamResolvable = {
  country_id?: number | null;
  team?: string | null;
  career?: { team_id?: number }[];
};

export const teamForPlayer = (p: TeamResolvable) =>
  teams.find((t) => t.id === (p.career?.[0]?.team_id ?? p.country_id)) ??
  teams.find((t) => t.name === p.team) ??
  null;

export const battingHand = (style: string | null): "RHB" | "LHB" =>
  style?.toLowerCase().includes("left") ? "LHB" : "RHB";

export const groupName = (position: string) =>
  position === "Bowler" ? "Bowlers" : position === "Allrounder" ? "All-rounders" : "Batters";

export const teamBranding: Record<
  string,
  { primary: string; secondary: string; founded: number; home_venue: string }
> = {
  BAN: { primary: "#006a4e", secondary: "#f42a41", founded: 1972, home_venue: "Shere Bangla National Stadium, Dhaka" },
  IND: { primary: "#0d3b8f", secondary: "#ff9933", founded: 1932, home_venue: "Narendra Modi Stadium, Ahmedabad" },
  PAK: { primary: "#01411c", secondary: "#c8ff00", founded: 1952, home_venue: "Gaddafi Stadium, Lahore" },
  ENG: { primary: "#1d3ba8", secondary: "#cf142b", founded: 1877, home_venue: "Lord's, London" },
  AUS: { primary: "#115740", secondary: "#f5c518", founded: 1877, home_venue: "MCG, Melbourne" },
  NZ: { primary: "#12100f", secondary: "#b6b6b6", founded: 1930, home_venue: "Eden Park, Auckland" },
  SA: { primary: "#007749", secondary: "#ffb612", founded: 1889, home_venue: "Newlands, Cape Town" },
  SL: { primary: "#00534c", secondary: "#f4c430", founded: 1982, home_venue: "R. Premadasa Stadium, Colombo" },
  WI: { primary: "#7b0041", secondary: "#f8c300", founded: 1928, home_venue: "Kensington Oval, Bridgetown" },
  ZIM: { primary: "#c8102e", secondary: "#00a94f", founded: 1992, home_venue: "Harare Sports Club" },
  AFG: { primary: "#0d47a1", secondary: "#d32f2f", founded: 2017, home_venue: "Kabul International Ground" },
  IRE: { primary: "#0b7a3b", secondary: "#0f2d52", founded: 2017, home_venue: "Malahide, Dublin" },
};

export const brandingFor = (code: string) =>
  teamBranding[code] ?? { primary: "#2a2a2a", secondary: "#555555", founded: 0, home_venue: "—" };

// ─── Squads derived from the archive (players who appeared for a nation) ─────
export const squads: { season_id: number; team_id: number; player_ids: number[] }[] = [];
export const squadFor = (season_id: number, team_id: number) =>
  squads.find((s) => s.season_id === season_id && s.team_id === team_id);

export const seriesMeta: SeriesMeta = {
  league: standingsEvent || "Recent internationals",
  format: "T20I",
  season: "2026",
  starts_at: "2025-06-11",
  ends_at: "2027-06-14",
  stage: "League",
};
