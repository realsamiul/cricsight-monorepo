import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader } from "@/components/cricket/PageHeader";
import { flagFor, rankings, teamById } from "@/lib/cricket-data";

const title = "Team Ratings";
const description = "Elo ratings computed from every completed international in the archive — Test, ODI and T20I.";
const formats = [
  { key: "test", label: "Test" },
  { key: "odi", label: "ODI" },
  { key: "t20i", label: "T20I" },
] as const;

export const Route = createFileRoute("/rankings")({
  head: () => ({
    meta: [
      { title: `${title} — Cricket Match Centre` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} — Cricket Match Centre` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RankingsPage,
});

function RankingsPage() {
  const [format, setFormat] = useState<(typeof formats)[number]["key"]>("test");
  const rows = rankings[format].data[0]?.team ?? [];

  return (
    <main className="min-h-screen bg-background pb-32">
      <PageHeader eyebrow="Category 06" title={title} blurb={description}>
        <div className="mt-6 flex flex-wrap gap-2">
          {formats.map((f) => (
            <button
              key={f.key}
              onClick={() => setFormat(f.key)}
              className={`caps rounded-full px-4 py-1.5 text-[0.6rem] font-semibold transition-colors ${
                format === f.key
                  ? "bg-navy-foreground text-navy"
                  : "border border-navy-foreground/25 text-navy-foreground/70 hover:text-navy-foreground"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </PageHeader>

      <section className="mx-auto max-w-4xl px-4 py-6">
        <p className="caps text-[0.6rem] text-muted-foreground">
          Elo · computed from {rows.reduce((a, r) => a + r.matches, 0).toLocaleString()} matches · Cricsheet
        </p>
        <div className="mt-3 overflow-hidden rounded-xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-navy text-navy-foreground">
                <th className="caps px-3 py-2.5 text-left text-[0.6rem]">Pos</th>
                <th className="caps px-3 py-2.5 text-left text-[0.6rem]">Team</th>
                <th className="caps px-3 py-2.5 text-right text-[0.6rem]">M</th>
                <th className="caps px-3 py-2.5 text-right text-[0.6rem]">Pts</th>
                <th className="caps px-3 py-2.5 text-right text-[0.6rem]">Rating</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.code} className={i % 2 ? "bg-row-alt" : "bg-surface"}>
                  <td className="px-3 py-3 text-left font-semibold tabular-nums text-card-foreground">
                    {r.position}
                  </td>
                  <td className="px-3 py-3">
                    <span className="flex items-center gap-2">
                      <span aria-hidden>{flagFor(r.code)}</span>
                      <span className="caps text-xs font-semibold text-card-foreground">
                        {r.code}
                      </span>
                      <span className="hidden text-xs text-muted-foreground sm:inline">
                        {teamById(r.id)?.name ?? r.code}
                      </span>
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums text-card-foreground">{r.matches}</td>
                  <td className="px-3 py-3 text-right tabular-nums text-card-foreground">{r.points}</td>
                  <td className="px-3 py-3 text-right font-bold tabular-nums text-crimson">
                    {r.rating}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
