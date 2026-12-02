import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import { useMemo } from "react";
import { Trophy } from "lucide-react";
import { fixtures } from "@/lib/cricket-data";
import { fixtureToScorecard } from "@/lib/scorecard-derive";
import { InningsPanel } from "@/components/scorecard/InningsPanel";

export const Route = createFileRoute("/scorecard")({
  head: () => ({
    meta: [
      { title: "Live Cricket Scorecard — WF vs MINY Match Centre" },
      {
        name: "description",
        content:
          "Full ball-accurate cricket scorecard: batting, bowling, extras, fall of wickets and totals for Washington Freedom vs MI New York.",
      },
      { property: "og:title", content: "Live Cricket Scorecard — WF vs MINY Match Centre" },
      {
        property: "og:description",
        content:
          "Batting and bowling cards, extras, fall of wickets and innings totals in a premium broadcast-style match centre.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>) => ({
    match: typeof search["match"] === "string" ? (search["match"] as string) : undefined,
  }),
  component: ScorecardPage,
});

function ScorecardPage() {
  const { match } = useSearch({ from: "/scorecard" });

  // ?match=<fixtureId> picks a real match; otherwise use the most recent one
  // that actually has a full scorecard to render.
  const fixture = useMemo(
    () =>
      (match ? fixtures.find((f) => String(f.id) === String(match)) : undefined) ??
      fixtures.find((f) => (f.scoreboards?.length ?? 0) >= 2) ??
      fixtures[0],
    [match],
  );

  if (!fixture) {
    return (
      <main className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">No scorecard available</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Pick a match from the match list to see its full scorecard.
        </p>
        <Link to="/matches" className="mt-6 inline-block underline">
          Browse matches
        </Link>
      </main>
    );
  }

  const { matchMeta, innings } = fixtureToScorecard(fixture);

  return (
    <main className="min-h-screen bg-background pb-32">
      <header className="bg-navy text-navy-foreground">
        <div className="mx-auto max-w-4xl px-4 py-8 text-center">
          <p className="caps text-[0.7rem] opacity-80">{matchMeta.venue}</p>
          <p className="caps mt-1 text-[0.7rem] opacity-70">{matchMeta.date}</p>

          <span className="caps mt-4 inline-block rounded-md bg-crimson px-5 py-2 text-[0.7rem] font-bold text-crimson-foreground">
            {matchMeta.status}
          </span>

          <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
            <div className="min-w-0 text-right">
              <p className="text-2xl font-bold">{matchMeta.home.code}</p>
              <p className="mt-1 text-lg font-semibold tabular-nums">{matchMeta.home.score}</p>
              <p className="text-[0.7rem] opacity-70">({matchMeta.home.overs})</p>
            </div>
            <span className="caps text-[0.65rem] opacity-60">vs</span>
            <div className="min-w-0 text-left">
              <p className="text-2xl font-bold">{matchMeta.away.code}</p>
              <p className="mt-1 text-lg font-semibold tabular-nums">{matchMeta.away.score}</p>
              <p className="text-[0.7rem] opacity-70">({matchMeta.away.overs})</p>
            </div>
          </div>

          <h1 className="caps mt-6 text-base font-bold sm:text-lg">{matchMeta.result}</h1>
          <p className="caps mt-2 text-[0.7rem] opacity-70">{matchMeta.toss}</p>
          <p className="mt-2 text-[0.65rem] opacity-60">
            {[matchMeta.venue, matchMeta.date].filter(Boolean).join(" · ")}
          </p>

          <div className="mt-7 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-navy-foreground/15 bg-navy-foreground/10 px-4 py-4 text-left">
            <div className="flex min-w-0 items-center gap-3">
              <Trophy className="h-5 w-5 shrink-0 text-crimson" />
              <div className="min-w-0">
                <p className="caps text-[0.65rem] opacity-75">Player of the Match</p>
                <p className="caps truncate text-sm font-bold">{matchMeta.potm.name}</p>
              </div>
            </div>
            <Link
              to="/matches/$fixtureId"
              params={{ fixtureId: String(fixture.id) }}
              className="caps shrink-0 text-[0.6rem] font-semibold opacity-80 underline-offset-4 hover:underline"
            >
              Match centre →
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto mt-6 flex max-w-4xl flex-col gap-4 px-4">
        {innings.map((inn, i) => (
          <InningsPanel key={inn.id} innings={inn} defaultOpen={i === 0} />
        ))}
      </div>
    </main>
  );
}
