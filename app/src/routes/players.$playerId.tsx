import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import type { CareerRow, Player } from "@/lib/cricket-types";
import { PlayerAvatar } from "@/components/scorecard/PlayerAvatar";
import { BattingPill } from "@/components/cricket/PlayerCard";
import {
  ageFrom,
  teamForPlayer,
  battingHand,
  flagFor,
  groupName,
  hasCareer,
  resolvedBattingAverage,
} from "@/lib/cricket-data";
import { resolvePlayer } from "@/lib/api/players";

export const BAN_TEAM = { code: "BAN", name: "Bangladesh" };

export const Route = createFileRoute("/players/$playerId")({
  head: (ctx) => {
    const p = (ctx.loaderData as { player: Player } | undefined)?.player;
    const title = p ? `${p.fullname} — Career Dashboard` : "Player — Cricket Match Centre";
    const description = p
      ? `${p.fullname}: ${groupName(p.position.name)}. Multi-format career batting and bowling aggregates.`
      : "Player career dashboard.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "profile" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(p ? [] : [{ name: "robots", content: "noindex" }]),
      ],
      links: p
        ? [{ rel: "canonical", href: `https://monarqlabs.com/players/${p._canonical_id ?? p.id}` }]
        : [],
      scripts: p
        ? [
            {
              type: "application/ld+json",
              children: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "Person",
                name: p.fullname,
                jobTitle: p.position.name,
                ...(p.image_path ? { image: p.image_path } : {}),
                affiliation: { "@type": "SportsTeam", name: teamForPlayer(p)?.name ?? "International" },
              }),
            },
          ]
        : [],
    };
  },

  loader: async ({ params }) => {
    const player = resolvePlayer(params.playerId);
    if (!player) throw notFound();
    return { player };
  },
  component: PlayerProfile,
});

const cols = [
  ["M", "matches"],
  ["I", "innings"],
  ["Runs", "runs_scored"],
  ["HS", "highest_innings"],
  ["Avg", "average"],
  ["SR", "strike_rate"],
  ["50", "fifty"],
  ["100", "hundred"],
  ["Wkts", "wickets"],
  ["Econ", "econ"],
] as const;

const cellValue = (row: CareerRow, key: (typeof cols)[number][1]): number => {
  if (key === "matches") return row.matches;
  if (key === "wickets") return row.bowling.wickets;
  if (key === "econ") return row.bowling.econ;
  return row.batting[key];
};

function PlayerProfile() {
  const { player } = Route.useLoaderData() as { player: Player };
  const resolved = teamForPlayer(player);
  const team = resolved ?? { code: "ICC", name: "International" };


  return (
    <main className="min-h-screen bg-background pb-32">
      <header className="relative overflow-hidden bg-navy px-6 pb-8 pt-10 text-navy-foreground sm:px-10">
        <span
          aria-hidden
          className="pointer-events-none absolute -right-6 top-2 select-none font-logo text-[6rem] leading-none text-navy-foreground/5 sm:text-[9rem]"
        >
          {team.code}
        </span>

        <Link to="/teams" className="caps text-[0.65rem] opacity-60 hover:opacity-100">
          ← Back
        </Link>

        <div className="relative mt-6 flex items-end gap-4">
          <PlayerAvatar
            name={player.fullname}
            src={player.image_path ?? undefined}
            className="h-24 w-24 text-lg ring-2 ring-navy-foreground/20"
          />
          <div className="min-w-0">
            <p className="caps text-[0.65rem] opacity-60">
              {groupName(player.position.name)}
            </p>
            <h1 className="caps mt-1 text-3xl font-bold leading-tight sm:text-4xl">
              {player.firstname} {player.lastname}
            </h1>
            <p className="mt-1 flex items-center gap-2 text-xs opacity-70">
              <span aria-hidden className="text-base">
                {flagFor(team.code)}
              </span>
              {team.name} · {team.code}
            </p>
          </div>
        </div>

        <div className="relative mt-5 flex flex-wrap gap-2">
          <BattingPill style={battingHand(player.battingstyle)} />
          {player.bowlingstyle && (
            <span className="caps rounded-md bg-navy-foreground/12 px-2 py-0.5 text-[0.55rem] font-semibold">
              {player.bowlingstyle}
            </span>
          )}
          <span className="caps rounded-md bg-navy-foreground/12 px-2 py-0.5 text-[0.55rem] font-semibold">
            {[player.dateofbirth, ageFrom(player.dateofbirth) ? `${ageFrom(player.dateofbirth)} yrs` : null].filter(Boolean).join(" · ") || "Career totals"}
          </span>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-4 py-6">
        <h2 className="caps text-sm font-bold text-foreground">Career statistics</h2>

        {!hasCareer(player) ? (
          <p className="mt-4 rounded-xl border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground">
            No recorded career
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full min-w-[46rem] text-sm">
              <thead>
                <tr className="bg-navy text-navy-foreground">
                  <th className="caps px-3 py-2.5 text-left text-[0.6rem]">Format</th>
                  {cols.map(([label]) => (
                    <th key={label} className="caps px-3 py-2.5 text-right text-[0.6rem]">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {player.career.map((row: CareerRow, i: number) => {
                  const avg = resolvedBattingAverage(row.batting);
                  return (
                    <tr
                      key={row.type}
                      className={i % 2 ? "bg-row-alt" : "bg-surface"}
                    >
                      <td className="caps px-3 py-2.5 text-left text-xs font-semibold text-card-foreground">
                        {row.type}
                        <span className="ml-2 text-[0.6rem] font-normal text-muted-foreground">
                          S{row.season_id} · T{row.team_id}
                        </span>
                      </td>
                      {cols.map(([label, key]) => (
                        <td
                          key={label}
                          className="px-3 py-2.5 text-right tabular-nums text-card-foreground"
                        >
                          {key === "average"
                            ? avg === null
                              ? "—"
                              : avg.toFixed(2)
                            : cellValue(row, key) || (cellValue(row, key) === 0 ? "0" : "—")}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
