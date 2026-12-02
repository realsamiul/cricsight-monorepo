import type { Batter, Bowler, Extras, FallOfWicket, Innings } from "@/lib/scorecard-types";
import { runRate as rateFromOvers } from "@/lib/overs";

/**
 * Sportmonks live fixture -> the same Innings shape the archive scorecard uses,
 * so the live view and the historical view render through identical components.
 *
 * Sportmonks quirks handled here:
 *  - `bowling` rows carry no scoreboard label; bowlers are attributed to the
 *    innings their team bowled in (the opposite of the batting team).
 *  - Dismissal text is assembled from `wicket_id` style fields, which are
 *    partially populated in-play, so anything missing degrades to "out".
 *  - `extras` are often `{}` early in an innings; fall back to the difference
 *    between the total and the sum of batter scores.
 */

type SmPlayer = {
  id: number;
  fullname: string;
  image_path: string | null;
  position?: { name?: string };
  lineup?: { team_id?: number; captain?: boolean; wicketkeeper?: boolean };
};

type SmBat = {
  player_id: number;
  team_id: number;
  scoreboard: string;
  score: number;
  ball: number;
  four_x: number;
  six_x: number;
  rate: number;
  active: boolean;
  fow_score: number | null;
  fow_balls: number | null;
  sort: number;
};

type SmBowl = {
  player_id: number;
  team_id?: number;
  overs: number;
  medians: number;
  runs: number;
  wickets: number;
  rate: number;
  wide: number;
  noball: number;
};

type SmBoard = {
  scoreboard: string;
  team_id: number;
  /** Sportmonks leaves `score` null on the total row; the figure is in `total`. */
  score: number | null;
  total?: number;
  type?: "total" | "extra";
  wickets: number;
  overs: string;
  extras?: { wide?: number; bye?: number; leg_bye?: number; noball?: number; total?: number };
};

export type SmFixture = {
  id: number;
  type: string;
  status: string;
  note: string | null;
  starting_at: string;
  live: boolean;
  venue?: { name?: string; city?: string };
  localteam?: { id: number; name: string; code: string };
  visitorteam?: { id: number; name: string; code: string };
  runs?: { team_id: number; score: number; wickets: number; overs: string }[];
  scoreboards?: SmBoard[];
  batting?: SmBat[];
  bowling?: SmBowl[];
  lineup?: SmPlayer[];
  tosswon?: { name?: string };
  elected?: string;
  manofmatch?: { fullname?: string };
};

export function buildLiveScorecard(fixture: SmFixture) {
  const players = new Map<number, SmPlayer>();
  for (const p of fixture.lineup ?? []) players.set(p.id, p);

  const nameOf = (id: number) => players.get(id)?.fullname ?? `#${id}`;

  // Two rows are emitted per innings — one for extras, one for the total.
  // Only the total row is a scoreboard; keeping both duplicated every innings.
  const boards = (fixture.scoreboards ?? []).filter(
    (b) => b.type !== "extra",
  );
  const scoreOf = (b: SmBoard) => b.total ?? b.score ?? 0;
  const batting = fixture.batting ?? [];
  const bowling = fixture.bowling ?? [];

  const innings: Innings[] = boards
    .map((board): Innings | null => {
      const batRows = batting
        .filter((b) => b.scoreboard === board.scoreboard)
        .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));

      if (batRows.length === 0) return null;

      // Bowlers belong to the side that was NOT batting in this innings.
      const bowlRows = bowling.filter((w) => {
        const team = w.team_id ?? players.get(w.player_id)?.lineup?.team_id;
        return team != null && team !== board.team_id;
      });

      const batters: Batter[] = batRows.map((b) => ({
        id: String(b.player_id),
        name: nameOf(b.player_id),
        ...(players.get(b.player_id)?.image_path
          ? { avatar: players.get(b.player_id)!.image_path as string }
          : {}),
        ...(players.get(b.player_id)?.lineup?.captain ? { captain: true } : {}),
        ...(players.get(b.player_id)?.lineup?.wicketkeeper ? { keeper: true } : {}),
        dismissal: b.active ? "not out" : "out",
        notOut: b.active,
        score: b.score,
        ball: b.ball,
        four_x: b.four_x,
        six_x: b.six_x,
        fow_score: b.fow_score,
        fow_balls: b.fow_balls,
      }));

      const bowlers: Bowler[] = bowlRows.map((w) => ({
        id: String(w.player_id),
        name: nameOf(w.player_id),
        ...(players.get(w.player_id)?.image_path
          ? { avatar: players.get(w.player_id)!.image_path as string }
          : {}),
        overs: w.overs,
        medians: w.medians,
        runs: w.runs,
        wickets: w.wickets,
        rate: w.rate,
        wides: w.wide,
        noballs: w.noball,
      }));

      const batterRuns = batters.reduce((a, b) => a + b.score, 0);
      const declaredExtras = board.extras?.total ?? 0;
      const boardScore = scoreOf(board);
      const extras: Extras = {
        total: Math.max(boardScore - batterRuns, declaredExtras, 0),
        ...(board.extras?.wide ? { wide: board.extras.wide } : {}),
        ...(board.extras?.bye ? { bye: board.extras.bye } : {}),
        ...(board.extras?.leg_bye ? { leg_bye: board.extras.leg_bye } : {}),
        ...(board.extras?.noball ? { noball: board.extras.noball } : {}),
      };

      const fow: FallOfWicket[] = batRows
        .filter((b) => b.fow_score != null && !b.active)
        .map((b, i) => ({
          wicket: i + 1,
          score: b.fow_score as number,
          batter: nameOf(b.player_id),
          over: b.fow_balls != null ? String(b.fow_balls) : "",
        }));



      return {
        id: board.scoreboard,
        team:
          fixture.localteam?.id === board.team_id
            ? fixture.localteam.name
            : fixture.visitorteam?.id === board.team_id
              ? fixture.visitorteam.name
              : "Innings",
        label:
          board.scoreboard === "S1"
            ? "1st Innings"
            : board.scoreboard === "S2"
              ? "2nd Innings"
              : board.scoreboard === "S3"
                ? "3rd Innings"
                : "4th Innings",
        score: boardScore,
        wickets: board.wickets,
        overs: String(board.overs),
        runRate: rateFromOvers(boardScore, board.overs),
        boundaries4: batters.reduce((a, b) => a + b.four_x, 0),
        boundaries6: batters.reduce((a, b) => a + b.six_x, 0),
        batters,
        bowlers,
        extras,
        didNotBat: [],
        fow,
      } satisfies Innings;
    })
    .filter((x): x is Innings => x !== null);

  return {
    fixture,
    innings,
    meta: {
      venue: fixture.venue?.name ?? "Venue TBC",
      date: new Date(fixture.starting_at).toLocaleDateString(undefined, {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      status: fixture.status,
      result: fixture.note ?? (fixture.live ? "In progress" : "Result pending"),
      toss: fixture.elected
        ? `${fixture.tosswon?.name ?? "—"} won the toss and elected to ${fixture.elected}`
        : "Toss not recorded",
      potm: fixture.manofmatch?.fullname ?? null,
    },
  };
}
