import type { Fixture } from "@/lib/cricket-types";
import type { Batter, Bowler, Extras, FallOfWicket, Innings } from "@/lib/scorecard-types";
import { runRate as rateFromOvers } from "@/lib/overs";

/**
 * Adapt a Cricsheet-derived fixture into the scorecard renderer's contract.
 *
 * Every value here is measured from the delivery stream — nothing is estimated.
 * Two things are deliberately conservative:
 *   - `didNotBat` cannot be derived from Cricsheet reliably (it records the XI
 *     and the batters who faced, not the order), so it stays empty rather than
 *     guessing.
 *   - Extras come from the innings total minus batter runs, which is exact.
 */

type RawBat = {
  player_id: number;
  player_name: string;
  score: number;
  ball: number;
  four_x: number;
  six_x: number;
  rate: number;
  scoreboard: string;
  dismissal: string;
  out: boolean;
};

type RawBowl = {
  player_id: number;
  player_name: string;
  overs: number;
  medians: number;
  runs: number;
  wickets: number;
  rate: number;
  wide: number;
  noball: number;
  scoreboard?: string;
};

type RawFow = { wicket: number; score: number; batter: string; over: string };

export function toInnings(fixture: Fixture, sb: "S1" | "S2" | "S3" | "S4"): Innings | null {
  const board = (fixture.scoreboards ?? []).find((s) => s.scoreboard === sb);
  if (!board) return null;

  const batting = ((fixture.batting ?? []) as unknown as RawBat[]).filter(
    (b) => b.scoreboard === sb,
  );
  if (batting.length === 0) return null;

  const bowling = ((fixture.bowling ?? []) as unknown as RawBowl[]).filter(
    (b) => (b as { team_id?: number }).team_id !== board.team_id,
  );

  const teamName =
    fixture.localteam?.id === board.team_id
      ? fixture.localteam.name
      : fixture.visitorteam?.id === board.team_id
        ? fixture.visitorteam.name
        : "Innings";

  const batters: Batter[] = batting.map((b, i) => ({
    id: String(b.player_id),
    name: b.player_name,
    dismissal: b.out ? b.dismissal : "not out",
    notOut: !b.out,
    score: b.score,
    ball: b.ball,
    four_x: b.four_x,
    six_x: b.six_x,
  }));

  const bowlers: Bowler[] = bowling.map((b) => ({
    id: String(b.player_id),
    name: b.player_name,
    overs: b.overs,
    medians: b.medians,
    runs: b.runs,
    wickets: b.wickets,
    rate: b.rate,
    wides: b.wide,
    noballs: b.noball,
  }));

  const batterRuns = batters.reduce((a, b) => a + b.score, 0);
  const extrasTotal = Math.max(board.score - batterRuns, 0);
  const extras: Extras = {
    total: extrasTotal,
    wide: board.extras?.wide,
    bye: board.extras?.bye,
    leg_bye: board.extras?.leg_bye,
    noball: board.extras?.noball,
  };

  const fowMap = (fixture as unknown as { fow?: Record<string, RawFow[]> }).fow ?? {};
  const fow: FallOfWicket[] = (fowMap[sb] ?? []).map((f) => ({
    wicket: f.wicket,
    score: f.score,
    batter: f.batter,
    over: f.over,
  }));

  // "19.4" is 19 overs + 4 balls, not 19.4 overs.
  const runRate = rateFromOvers(board.score, board.overs);

  return {
    id: sb,
    team: teamName,
    label: sb === "S1" ? "1st Innings" : sb === "S2" ? "2nd Innings" : `${sb} Innings`,
    score: board.score,
    wickets: board.wickets,
    overs: board.overs,
    runRate,
    boundaries4: batters.reduce((a, b) => a + b.four_x, 0),
    boundaries6: batters.reduce((a, b) => a + b.six_x, 0),
    batters,
    bowlers,
    extras,
    didNotBat: [],
    fow,
  };
}

export function fixtureToScorecard(fixture: Fixture) {
  const innings = (["S1", "S2", "S3", "S4"] as const)
    .map((sb) => toInnings(fixture, sb))
    .filter((x): x is Innings => x !== null);

  return {
    matchMeta: {
      venue: fixture.venue?.name ?? "Venue TBC",
      date: new Date(fixture.starting_at).toLocaleDateString(undefined, {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      status: fixture.status,
      result: fixture.note ?? "Result pending",
      toss: fixture.elected
        ? `${fixture.tosswon?.name ?? "—"} won the toss and elected to ${fixture.elected}`
        : "Toss not recorded",
      home: {
        code: fixture.localteam.code,
        name: fixture.localteam.name,
        score: fixture.localteam.score ?? "—",
        overs: `${fixture.total_overs_played ?? ""}`,
      },
      away: {
        code: fixture.visitorteam.code,
        name: fixture.visitorteam.name,
        score: fixture.visitorteam.score ?? "—",
        overs: `${fixture.total_overs_played ?? ""}`,
      },
      potm: {
        name: fixture.manofmatch?.fullname ?? "Not recorded",
        figures: "",
      },
    },
    innings,
  };
}
