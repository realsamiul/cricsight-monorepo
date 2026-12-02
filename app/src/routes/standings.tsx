import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader } from "@/components/cricket/PageHeader";
import { FilterBar } from "@/components/cricket/FilterBar";
import { continents, countries, seasons, stages } from "@/lib/gcs-data";
import { flagFor, seriesMeta, standings, teams } from "@/lib/cricket-data";


const title = "Standings";
const description = "Tournament points table with win/loss splits and net run rate.";

export const Route = createFileRoute("/standings")({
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
  component: StandingsPage,
});

const cols = [
  ["M", "matches"],
  ["W", "won"],
  ["L", "lost"],
  ["D", "drawn"],
  ["T", "tied"],
  ["NR", "no_result"],
  ["Pts", "points"],
] as const;

const continentOfTeam = (teamName: string) => {
  const entry = Object.values(countries).find((c) => c.name === teamName);
  return entry?.continent_id ?? null;
};

function StandingsPage() {
  const [continent, setContinent] = useState<number | "all">("all");
  const [season, setSeason] = useState<number | "all">("all");
  const [stage, setStage] = useState<number | "all">("all");

  const rows = standings.filter(
    (r) => continent === "all" || continentOfTeam(r.team_name) === continent,
  );
  const stageName = stage === "all" ? seriesMeta.stage : stages.find((s) => s.id === stage)!.name;
  const seasonName = season === "all" ? seriesMeta.season : seasons.find((s) => s.id === season)!.name;

  return (
    <main className="min-h-screen bg-background pb-32">
      <PageHeader eyebrow="Category 07" title={seriesMeta.league} blurb={description}>
        <div className="mt-5 flex flex-wrap gap-2 text-[0.6rem]">
          <span className="caps rounded-md bg-crimson px-2 py-1 font-bold text-crimson-foreground">
            {stageName}
          </span>
          <span className="caps rounded-md bg-navy-foreground/12 px-2 py-1 font-semibold">
            {seriesMeta.format}
          </span>
          <span className="caps rounded-md bg-navy-foreground/12 px-2 py-1 font-semibold">
            Season {seasonName}
          </span>
          <span className="caps rounded-md bg-navy-foreground/12 px-2 py-1 font-semibold">
            {seriesMeta.starts_at} → {seriesMeta.ends_at}
          </span>
        </div>

        <div className="mt-6">
          <FilterBar
            groups={[
              { key: "continent", label: "Continent", options: continents, value: continent, onChange: setContinent },
              { key: "season", label: "Season", options: seasons, value: season, onChange: setSeason },
              { key: "stage", label: "Stage", options: stages, value: stage, onChange: setStage },
            ]}
          />
        </div>
      </PageHeader>

      <section className="mx-auto max-w-4xl px-4 py-6">
        <h2 className="caps text-sm font-bold text-foreground">
          Points table · {rows.length} of {teams.length} teams
        </h2>

        <div className="mt-3 overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full min-w-[38rem] text-sm">
            <thead>
              <tr className="bg-navy text-navy-foreground">
                <th className="caps px-3 py-2.5 text-left text-[0.6rem]">Pos</th>
                <th className="caps px-3 py-2.5 text-left text-[0.6rem]">Team</th>
                {cols.map(([l]) => (
                  <th key={l} className="caps px-3 py-2.5 text-right text-[0.6rem]">
                    {l}
                  </th>
                ))}
                <th className="caps px-3 py-2.5 text-right text-[0.6rem]">NRR</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.team_id} className={i % 2 ? "bg-row-alt" : "bg-surface"}>
                  <td className="px-3 py-3 font-semibold tabular-nums text-card-foreground">
                    {r.position}
                  </td>
                  <td className="px-3 py-3">
                    <span className="flex items-center gap-2">
                      <span aria-hidden>{flagFor(r.team_code)}</span>
                      <span className="caps text-xs font-semibold text-card-foreground">
                        {r.team_code}
                      </span>
                      <span className="hidden text-xs text-muted-foreground sm:inline">
                        {r.team_name}
                      </span>
                    </span>
                  </td>
                  {cols.map(([l, k]) => (
                    <td
                      key={l}
                      className={`px-3 py-3 text-right tabular-nums ${
                        k === "points" ? "font-bold text-card-foreground" : "text-muted-foreground"
                      }`}
                    >
                      {r[k]}
                    </td>
                  ))}
                  <td
                    className={`px-3 py-3 text-right tabular-nums font-semibold ${
                      r.net_run_rate >= 0 ? "text-navy" : "text-crimson"
                    }`}
                  >
                    {r.net_run_rate > 0 ? "+" : ""}
                    {r.net_run_rate.toFixed(2)}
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
