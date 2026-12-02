import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { MapPin } from "lucide-react";
import { BallTimeline } from "@/components/cricket/BallTimeline";
import { PartnershipsTab } from "@/components/cricket/PartnershipsTab";
import { StatusPill } from "@/components/cricket/MatchCard";
import type { Delivery } from "@/lib/gcs-data";
import { DataHealthBadge } from "@/components/cricket/DataHealthBadge";
import { fixtures, flagFor, formatStart } from "@/lib/cricket-data";
import {
  fixtureOfficials,
  officialById,
  officialRoleLabels,
  type Partnership,
  type OfficialRole,
} from "@/lib/gcs-data";

const fixtureById = (id: number) => fixtures.find((f) => f.id === id);
const tabs = ["BALL BY BALL", "PARTNERSHIPS", "OFFICIALS"] as const;

export const Route = createFileRoute("/matches/$fixtureId")({
  head: ({ params }) => {
    const f = fixtureById(Number(params.fixtureId));
    const title = f
      ? `${f.localteam.name} v ${f.visitorteam.name} — Live Commentary`
      : "Match — Cricket Match Centre";
    const description = f
      ? `${f.type} at ${f.venue?.name ?? "venue TBC"}, ${f.venue?.city ?? ""}. Ball-by-ball timeline, partnerships and match officials.`
      : "Match detail.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(f ? [] : [{ name: "robots", content: "noindex" }]),
      ],
      links: f
        ? [
            {
              rel: "canonical",
              href: `https://architect-ai-ui.lovable.app/matches/${params.fixtureId}`,
            },
          ]
        : [],
      scripts: f
        ? [
            {
              type: "application/ld+json",
              children: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "SportsEvent",
                name: `${f.localteam.name} v ${f.visitorteam.name}`,
                sport: "Cricket",
                startDate: f.starting_at,
                eventStatus:
                  f.status === "COMPLETED"
                    ? "https://schema.org/EventScheduled"
                    : "https://schema.org/EventScheduled",
                competitor: [f.localteam, f.visitorteam].map((t) => ({
                  "@type": "SportsTeam",
                  name: t.name,
                })),
                location: {
                  "@type": "Place",
                  name: f.venue?.name ?? "TBC",
                  address: { "@type": "PostalAddress", addressLocality: f.venue?.city ?? "" },
                },
              }),
            },
          ]
        : [],
    };
  },

  loader: ({ params }) => {
    if (!fixtureById(Number(params.fixtureId))) throw notFound();
    return null;
  },
  component: MatchDetail,
});

type RawDelivery = {
  ball: number; bowler: string; batsman: string;
  runs: number; out: boolean; four: boolean; six: boolean;
};

/** Adapt the Cricsheet delivery shape to the renderer's contract. */
const toDelivery = (d: RawDelivery, i: number): Delivery => ({
  id: i,
  fixture_id: 0,
  ball: d.ball,
  bowler_id: 0,
  batsman_id: 0,
  batsman_one_on_creeze_id: 0,
  bowler: d.bowler,
  batsman: d.batsman,
  score: {
    runs: d.runs, four: d.four, six: d.six, out: d.out,
    bye: 0, leg_bye: 0, noball: 0, wide: 0,
  },
});

function MatchDetail() {
  const { fixtureId } = Route.useParams();
  const fixture = fixtureById(Number(fixtureId));
  const [tab, setTab] = useState<(typeof tabs)[number]>("BALL BY BALL");
  const [deliveries, setDeliveries] = useState<Delivery[] | null>(null);

  // Partnerships ship inline with the fixture; no extra request needed.
  const partnerships: Partnership[] = useMemo(() => {
    const bySb = (fixture as unknown as {
      partnerships?: Record<string, Omit<Partnership, "id" | "fixture_id">[]>;
    })?.partnerships;
    if (!bySb) return [];
    return Object.values(bySb)
      .flat()
      .map((p, i) => ({ ...p, id: i + 1, fixture_id: fixture?.id ?? 0 }));
  }, [fixture]);

  useEffect(() => {
    let live = true;
    fetch(`/deliveries/${fixtureId}.json`)
      .then((r) => (r.ok ? r.json() : []))
      .then((d: RawDelivery[]) => live && setDeliveries(d.map(toDelivery)))
      .catch(() => live && setDeliveries([]));
    return () => {
      live = false;
    };
  }, [fixtureId]);

  if (!fixture) return null;

  const offs = fixtureOfficials[fixture.id];

  return (
    <main className="min-h-screen bg-background pb-32">
      <header className="bg-navy px-6 pb-8 pt-10 text-navy-foreground sm:px-10">
        <div className="mx-auto max-w-4xl">
          <Link to="/matches" className="caps text-[0.65rem] opacity-60 hover:opacity-100">
            ← Matches
          </Link>

          <div className="mt-4 flex items-center gap-2">
            <StatusPill status={fixture.status} />
            <span className="caps rounded-md bg-navy-foreground/15 px-2 py-1 text-[0.6rem] font-semibold">
              {fixture.type}
            </span>
            <span className="caps text-[0.6rem] opacity-60">{fixture._canonical_id ?? "Uncatalogued fixture"}</span>
          </div>

          <h1 className="caps mt-4 text-2xl font-bold leading-tight sm:text-3xl">
            {fixture.localteam.name} v {fixture.visitorteam.name}
          </h1>

          <div className="mt-5 space-y-2">

            {[fixture.localteam, fixture.visitorteam].map((t) => (
              <div key={t.code} className="flex items-center gap-3">
                <span aria-hidden className="text-xl">
                  {flagFor(t.code)}
                </span>
                <span className="caps text-base font-bold">{t.code}</span>
                <span className="truncate text-xs opacity-60">{t.name}</span>
                <span className="ml-auto text-lg font-bold tabular-nums">{t.score ?? "—"}</span>
              </div>
            ))}
          </div>

          {fixture.note && (
            <p className="caps mt-3 text-[0.65rem] font-bold text-strike">{fixture.note}</p>
          )}

          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.7rem] opacity-70">
            <span className="flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {fixture.venue?.name ?? "Venue TBC"}{fixture.venue ? `, ${fixture.venue.city}` : ""}
            </span>
            <span className="tabular-nums">{formatStart(fixture.starting_at)}</span>
          </p>

          <div className="mt-6 flex flex-wrap gap-2">
            {tabs.map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`caps rounded-full px-4 py-1.5 text-[0.6rem] font-semibold transition-colors ${
                  tab === t
                    ? "bg-navy-foreground text-navy"
                    : "border border-navy-foreground/25 text-navy-foreground/70 hover:text-navy-foreground"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="sticky-score hidden md:block">
        <div className="mx-auto flex max-w-4xl items-center gap-4 px-4 py-2.5 text-navy-foreground">
          <span className="caps text-[0.6rem] font-bold opacity-70">{fixture.type}</span>
          {[fixture.localteam, fixture.visitorteam].map((t) => (
            <span key={t.code} className="caps flex items-center gap-2 text-[0.7rem]">
              <span className="font-bold">{t.code}</span>
              <span className="nums font-semibold">{t.score ?? "—"}</span>
            </span>
          ))}
          <span className="caps ml-auto text-[0.55rem] opacity-60">{fixture.note ?? "In progress"}</span>
        </div>
      </div>

      <section className="mx-auto max-w-4xl px-4 py-6">
        <DataHealthBadge entityKey={`fixture-${fixture.id}`} />

        <div className="mt-4">
          {tab === "BALL BY BALL" && <BallTimeline deliveries={deliveries ?? []} />}
          {tab === "PARTNERSHIPS" && <PartnershipsTab items={partnerships} />}
          {tab === "OFFICIALS" && (
            <div className="grid gap-3 sm:grid-cols-2">
              {offs ? (
                (Object.keys(officialRoleLabels) as OfficialRole[]).map((role) => {
                  const o = officialById(offs[role]);
                  return (
                    <article key={role} className="rounded-xl border border-border bg-card p-4">
                      <p className="caps text-[0.55rem] text-muted-foreground">
                        {officialRoleLabels[role]}
                      </p>
                      <p className="caps mt-1 text-sm font-semibold text-card-foreground">
                        {o?.fullname ?? "TBC"}
                      </p>
                    </article>
                  );
                })
              ) : (
                <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground sm:col-span-2">
                  Officials not yet appointed
                </p>
              )}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
