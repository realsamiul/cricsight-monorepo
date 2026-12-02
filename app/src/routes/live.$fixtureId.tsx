import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { MapPin, Radio } from "lucide-react";
import { flagFor } from "@/lib/cricket-data";
import { buildLiveScorecard, type SmFixture } from "@/lib/live-scorecard";
import { InningsPanel } from "@/components/scorecard/InningsPanel";

export const Route = createFileRoute("/live/$fixtureId")({
  head: ({ params }) => {
    const title = `Live match ${params.fixtureId} — Cricket Match Centre`;
    return {
      meta: [
        { title },
        { name: "description", content: "Ball-by-ball live cricket scorecard." },
        { property: "og:title", content: title },
        { property: "og:type", content: "website" },
      ],
    };
  },
  loader: ({ params }) => {
    if (!/^\d+$/.test(params.fixtureId)) throw notFound();
    return null;
  },
  component: LiveMatchPage,
});

const POLL_MS = 20_000;

function LiveMatchPage() {
  const { fixtureId } = Route.useParams();
  const [raw, setRaw] = useState<SmFixture | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;

    const load = async () => {
      try {
        const res = await fetch(`/api/live?fixture=${fixtureId}`, {
          headers: { Accept: "application/json" },
        });
        if (!res.ok) throw new Error(String(res.status));
        const json = (await res.json()) as { raw?: SmFixture };
        if (alive) {
          setRaw(json.raw ?? null);
          setError(null);
        }
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : "failed");
      }
    };

    void load();
    const id = window.setInterval(load, POLL_MS);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, [fixtureId]);

  if (error && !raw) {
    return (
      <main className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-xl font-bold">Live feed unavailable</h1>
        <p className="mt-2 text-sm text-muted-foreground">{error}</p>
        <Link to="/matches" className="mt-6 inline-block underline">
          Back to matches
        </Link>
      </main>
    );
  }

  if (!raw) {
    return (
      <main className="mx-auto max-w-xl px-4 py-24 text-center text-sm text-muted-foreground">
        Loading live scorecard…
      </main>
    );
  }

  const { innings, meta } = buildLiveScorecard(raw);
  const hasInnings = innings.length > 0;
  const finished = /finish|result|abandon|cancel/i.test(raw.status ?? "");
  const isLive = raw.live === true && !finished;

  return (
    <main className="min-h-screen bg-background pb-32">
      <header className="bg-navy px-6 pb-8 pt-10 text-navy-foreground sm:px-10">
        <div className="mx-auto max-w-4xl">
          <Link to="/matches" className="caps text-[0.65rem] opacity-60 hover:opacity-100">
            ← Matches
          </Link>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span
              className={`caps inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[0.6rem] font-bold ${
                isLive
                  ? "bg-crimson text-crimson-foreground"
                  : "bg-navy-foreground/15 text-navy-foreground"
              }`}
            >
              {isLive && <Radio className="h-3 w-3" />}
              {isLive ? "Live" : "Completed"}
            </span>
            <span className="caps rounded-md bg-navy-foreground/15 px-2 py-1 text-[0.6rem] font-semibold">
              {raw.type}
            </span>
            <span className="caps text-[0.6rem] opacity-70">{raw.status}</span>
          </div>

          <h1 className="caps mt-4 text-2xl font-bold leading-tight sm:text-3xl">
            {raw.localteam?.name} v {raw.visitorteam?.name}
          </h1>

          <div className="mt-5 space-y-2">
            {(raw.runs ?? []).map((r, i) => {
              const team =
                r.team_id === raw.localteam?.id ? raw.localteam : raw.visitorteam;
              return (
                <div key={`${r.team_id}-${i}`} className="flex items-center gap-3">
                  <span aria-hidden className="text-xl">
                    {flagFor(team?.code ?? "")}
                  </span>
                  <span className="caps text-base font-bold">{team?.code ?? "—"}</span>
                  <span className="truncate text-xs opacity-60">{team?.name}</span>
                  <span className="ml-auto text-lg font-bold tabular-nums">
                    {r.score}/{r.wickets}
                    <span className="ml-1 text-xs font-normal opacity-70">({r.overs})</span>
                  </span>
                </div>
              );
            })}
          </div>

          {raw.note && (
            <p className="caps mt-3 text-[0.65rem] font-bold text-strike">{raw.note}</p>
          )}

          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.7rem] opacity-70">
            <span className="flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {meta.venue}
              {raw.venue?.city ? `, ${raw.venue.city}` : ""}
            </span>
            <span className="tabular-nums">{meta.date}</span>
          </p>
        </div>
      </header>

      <div className="mx-auto mt-6 flex max-w-4xl flex-col gap-4 px-4">
        {hasInnings ? (
          innings.map((inn, i) => (
            <InningsPanel key={inn.id} innings={inn} defaultOpen={i === innings.length - 1} />
          ))
        ) : (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Scorecard will appear once the innings is under way.
          </p>
        )}
      </div>
    </main>
  );
}
