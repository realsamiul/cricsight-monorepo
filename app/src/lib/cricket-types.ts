// ─── GCS self-description fields on every raw file ───────────────────────────
export type GcsEntity = {
  _canonical_id: string | null; // null for non-12-nation fixtures (BPL etc.)
  _source: string;
  _source_id: number;
  _canonical_note?: string; // present when _canonical_id is null
};

// ─── Format strings exactly as they appear in source ─────────────────────────
export type CricketFormat =
  | "Test/5day"
  | "ODI"
  | "T20I"
  | "T20"
  | "4day"
  | "List A"
  | "First-class"
  | "T10";

// ─── Player bio (cricket/raw/sportmonks/players/{sm_id}.json) ─────────────────
export type PlayerBio = GcsEntity & {
  id: number; // Sportmonks id — file lookup only
  fullname: string;
  firstname: string;
  lastname: string;
  dateofbirth: string; // "YYYY-MM-DD"
  gender: string;
  battingstyle: string | null;
  bowlingstyle: string | null;
  position: { name: string };
  image_path: string | null; // W9: may be broken → use GCS path helper
  country_id: number; // W7: 190324 = "International" placeholder — never use for nationality
  updated_at: string;
};

// W1: average may be 0 when runs_scored > 0 — recompute
// W5: fow_balls → round to 1dp before display
export type CareerBatting = {
  runs_scored: number;
  innings: number;
  not_out: number;
  average: number; // W1: recompute if 0 and runs_scored > 0
  strike_rate: number;
  highest_innings: number;
  hundred: number;
  fifty: number;
  four_x: number;
  six_x: number;
};

export type CareerBowling = {
  overs: number;
  runs: number;
  wickets: number;
  average: number;
  econ: number;
  strike_rate: number;
  best_wickets: number;
  best_runs: number;
  fourwickets: number;
  fivewickets: number;
  ten_wickets: number;
  fow_balls: number; // W5: round to 1dp
};

export type CareerRow = {
  type: CricketFormat;
  season_id: number;
  team_id: number;
  matches: number;
  batting: CareerBatting; // always nested — NOT flat on player object
  bowling: CareerBowling;
};

export type Player = PlayerBio & {
  career: CareerRow[]; // W2: empty [] = no recorded career, never render as zeroes
};

// ─── Team ─────────────────────────────────────────────────────────────────────
export type Team = {
  id: number;
  name: string;
  code: string; // "BAN", "IND" — use for nationality (not country_id)
  national_team: boolean;
  image_path: string | null;
};

// ─── Venue — W13: capacity/floodlight nulls are normal ────────────────────────
export type Venue = {
  id: number;
  name: string;
  city: string;
  country_id: number;
  capacity: number | null;
  floodlight: boolean | null;
  image_path: string | null; // JPEG bytes even though path ends .jpg
  pitch?: string;
  ends?: string;
  opened?: number;
};

// ─── Official — W8: tv umpire resolves from officials/ only, never players/ ───
export type Official = {
  id: number;
  fullname: string;
  firstname: string;
  lastname: string;
  country_id: number;
};

// ─── Fixture shape (cricket/raw/sportmonks/fixtures/{sm_id}.json) ─────────────
export type FixtureRun = {
  team_id: number;
  score: number;
  wickets: number;
  overs: string;
};

export type FixtureScoreboard = {
  id: number;
  fixture_id: number;
  scoreboard: "S1" | "S2" | "S3" | "S4";
  team_id: number;
  score: number;
  wickets: number;
  overs: string;
  extras: { wide: number; bye: number; leg_bye: number; noball: number; total: number };
};

// W4: batting[] team_id may be nested — handle both flat and nested shapes
export type FixtureBatter = {
  player_id: number;
  score: number;
  ball: number;
  four_x: number;
  six_x: number;
  rate: number; // strike rate
  scoreboard: "S1" | "S2" | "S3" | "S4";
  bowling_player_id: number | null;
  catch_stump_player_id: number | null;
  runout_by_id: number | null;
  fow_score: number | null;
  fow_balls: number | null; // W5: round to 1dp
  sort: number;
  team_id: number;
};

// W6: "medians" in source = maidens — keep source field name exactly
export type FixtureBowler = {
  player_id: number;
  overs: number;
  medians: number; // source typo for "maidens" — do NOT rename
  runs: number;
  wickets: number;
  rate: number; // economy rate
  wide: number;
  noball: number;
};

// W6: batsman_one_on_creeze_id is a source typo — keep exactly
export type FixtureBall = {
  ball: number; // over.ball float e.g. 4.5
  bowler_id: number;
  batsman_id: number;
  batsman_one_on_creeze_id: number; // source typo — keep
  score_id: number;
  team_id: number;
  scoreboard: "S1" | "S2" | "S3" | "S4";
  batsman?: Record<string, unknown>;
  bowler?: Record<string, unknown>;
};

// W4: lineup entries may be nested — handle both shapes at runtime
export type LineupEntry = {
  player_id: number;
  team_id: number;
};

export type EmbeddedTeam = {
  id: number;
  name: string;
  code: string;
  image_path: string | null;
  score?: string | null; // display string e.g. "287/6 (50 Ov)"
};

export type Fixture = GcsEntity & {
  id: number;
  starting_at: string;
  status: "LIVE" | "COMPLETED" | "UPCOMING" | "ABANDONED" | "CANCELLED";
  type: CricketFormat;
  note: string | null; // null on abandoned/rain
  winner_team_id: number | null;
  elected: string | null;
  toss_won_team_id: number | null;
  total_overs_played: number | null;
  venue_id: number;
  firstumpire_id: number | null;
  secondumpire_id: number | null;
  tvumpire_id: number | null; // W8: resolve from officials/ only
  referee_id: number | null;
  man_of_match_id: number | null;
  man_of_series_id: number | null;
  runs: FixtureRun[];
  scoreboards: FixtureScoreboard[];
  batting: FixtureBatter[];
  bowling: FixtureBowler[];
  balls: FixtureBall[]; // empty for pre-2019 fixtures (W11)
  lineup: LineupEntry[];
  venue: Pick<Venue, "id" | "name" | "city"> | null;
  localteam: EmbeddedTeam;
  visitorteam: EmbeddedTeam;
  manofmatch: (Pick<PlayerBio, "id" | "fullname"> & GcsEntity) | null;
  tosswon: EmbeddedTeam | null;
  firstumpire: (Pick<Official, "id" | "fullname"> & GcsEntity) | null;
  secondumpire: (Pick<Official, "id" | "fullname"> & GcsEntity) | null;
  tvumpire: (Pick<Official, "id" | "fullname"> & GcsEntity) | null;
  weather_report?: { temp: number; icon: string } | null;
  draw_noresult?: boolean | null;
  localteam_dl_data?: unknown | null;
};

// ─── Rankings envelope (real GCS shape) ──────────────────────────────────────
export type RankingTeamRow = {
  position: number;
  rating: number;
  matches: number;
  points: number;
  id: number;
  code: string;
};

export type RankingsEnvelope = GcsEntity & {
  data: Array<{ team: RankingTeamRow[] }>;
};

// ─── Squad — W10: 2026-season squads may be empty ─────────────────────────────
export type Squad = GcsEntity & {
  data: PlayerBio[];
};

// ─── ID registry — canonical_id uses colon-slug format ───────────────────────
// "player:tamim-iqbal", "team:BAN", "venue:shere-bangla-national-stadium"
export type RegistryEntry = {
  canonical_id: string;
  name: string;
  ids: { sportmonks: number; cricbuzz?: number; cricsheet?: string };
  collided: boolean;
  entity: "player" | "team" | "venue" | "official";
};

// ─── ETL warning codes (all 13 from data_warnings.json) ──────────────────────
export const ETL_WARNING_CODES = [
  "career-avg-zero",
  "empty-career-rows",
  "ban-veteran-careers-missing",
  "lineup-nesting",
  "fow-float",
  "creeze-typo",
  "country-190324",
  "tv-umpire-37",
  "placeholder-images",
  "empty-squads",
  "test-coverage-sparse",
  "no-player-rankings",
  "venue-meta-gaps",
] as const;
export type EtlWarningCode = (typeof ETL_WARNING_CODES)[number];

// W7: never use country_id for nationality
export const COUNTRY_PLACEHOLDER_ID = 190324;
export const isPlaceholderCountry = (id: number) => id === COUNTRY_PLACEHOLDER_ID;

// ─── Presentation-only rows derived for league tables (not raw GCS) ──────────
export type StandingRow = {
  team_id: number;
  team_code: string;
  team_name: string;
  position: number;
  matches: number;
  won: number;
  lost: number;
  drawn: number;
  tied: number;
  no_result: number;
  points: number;
  net_run_rate: number;
};

export type SeriesMeta = {
  league: string;
  format: string;
  season: string;
  starts_at: string;
  ends_at: string;
  stage: string;
};
