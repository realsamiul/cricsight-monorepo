import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/cricket/PageHeader";
import { PlayerCard } from "@/components/cricket/PlayerCard";
import { brandingFor, players, squadFor, teams } from "@/lib/cricket-data";

const title = "Teams & Rosters";
const description = "Team bios, branding and season squads resolved from the id registry.";
const SEASON = 1806;

export const Route = createFileRoute("/teams")({
  head: () => ({
    meta: [
      { title: `${title} — Cricket Match Centre` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} — Cricket Match Centre` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://architect-ai-ui.lovable.app/teams" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Cricket teams",
          itemListElement: teams.map((t, i) => ({
            "@type": "ListItem",
            position: i + 1,
            item: { "@type": "SportsTeam", name: t.name },
          })),
        }),
      },
    ],
  }),

  component: TeamsPage,
});

function TeamsPage() {
  return (
    <main className="min-h-screen bg-background pb-32">
      <PageHeader eyebrow="Category 02" title={title} blurb={description} />

      <div className="mx-auto max-w-5xl space-y-6 px-4 py-6">
        {teams.map((team) => {
          const brand = brandingFor(team.code);
          const squad = squadFor(SEASON, team.id);
          const roster = (squad?.player_ids ?? [])
            .map((id) => players.find((p) => p.id === id))
            .filter(Boolean);

          return (
            <section
              key={team.id}
              className="overflow-hidden rounded-2xl border border-border bg-card"
            >
              <div
                className="flex items-center gap-4 p-5"
                style={{
                  background: `linear-gradient(120deg, ${brand.primary}, ${brand.secondary})`,
                }}
              >
                <span
                  aria-hidden
                  className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-white/15 text-lg font-bold text-white backdrop-blur-sm"
                >
                  {team.code}
                </span>
                <div className="min-w-0 text-white">
                  <h2 className="caps text-xl font-bold">{team.name}</h2>
                  <p className="text-[0.7rem] opacity-85">
                    Founded {brand.founded} · {brand.home_venue}
                  </p>
                  <div className="mt-2 flex gap-2 text-[0.6rem]">
                    {[brand.primary, brand.secondary].map((hex) => (
                      <span
                        key={hex}
                        className="rounded-md bg-black/25 px-2 py-0.5 font-mono uppercase"
                      >
                        {hex}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-4">
                <p className="caps text-[0.6rem] text-muted-foreground">
                  Season {SEASON} squad · season_{SEASON}_team_{team.id}.json
                </p>
                {roster.length === 0 ? (
                  <p className="mt-3 rounded-xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground">
                    Squad not yet published for season {SEASON}
                  </p>
                ) : (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {roster.map((p) => (
                      <PlayerCard key={p!.id} player={p!} />
                    ))}
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
