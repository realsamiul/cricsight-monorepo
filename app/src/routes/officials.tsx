import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader } from "@/components/cricket/PageHeader";
import {
  countries,
  officialRoleLabels,
  mockOfficials as officials,
  rolesForOfficial,
  type OfficialRole,
} from "@/lib/gcs-data";

const title = "Officials";
const description = "Match referees and umpires directory, resolved from the officials silo.";

export const Route = createFileRoute("/officials")({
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
  component: OfficialsPage,
});

const roleKeys = Object.keys(officialRoleLabels) as OfficialRole[];

function OfficialsPage() {
  const [role, setRole] = useState<OfficialRole | "all">("all");

  const list = officials
    .map((o) => ({ o, roles: rolesForOfficial(o.id) }))
    .filter(({ roles }) => role === "all" || roles.some((r) => r.role === role));

  return (
    <main className="min-h-screen bg-background pb-32">
      <PageHeader eyebrow="Category 05" title={title} blurb={description}>
        <div className="mt-6 flex flex-wrap gap-2">
          {(["all", ...roleKeys] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRole(r)}
              className={`caps rounded-full px-4 py-1.5 text-[0.6rem] font-semibold transition-colors ${
                role === r
                  ? "bg-navy-foreground text-navy"
                  : "border border-navy-foreground/25 text-navy-foreground/70 hover:text-navy-foreground"
              }`}
            >
              {r === "all" ? "All" : officialRoleLabels[r]}
            </button>
          ))}
        </div>
      </PageHeader>

      <section className="mx-auto grid max-w-5xl gap-3 px-4 py-6 sm:grid-cols-2 lg:grid-cols-3">
        {list.map(({ o, roles }) => {
          const c = countries[o.country_id];
          const unique = [...new Set(roles.map((r) => r.role))];
          return (
            <article
              key={o.id}
              className="rounded-2xl border border-border bg-card p-4 transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="flex items-center gap-3">
                <span className="caps flex h-11 w-11 items-center justify-center rounded-full bg-navy text-xs font-bold text-navy-foreground">
                  {o.firstname[0]}
                  {o.lastname[0]}
                </span>
                <div className="min-w-0">
                  <h2 className="caps truncate text-sm font-semibold text-card-foreground">
                    {o.fullname}
                  </h2>
                  <p className="truncate text-[0.7rem] text-muted-foreground">
                    {c?.flag} {c?.name} · ID {o.id}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {unique.map((r) => (
                  <span
                    key={r}
                    className={`caps rounded-md px-2 py-1 text-[0.55rem] font-bold ${
                      r === "referee_id"
                        ? "bg-crimson text-crimson-foreground"
                        : "bg-secondary text-secondary-foreground"
                    }`}
                  >
                    {officialRoleLabels[r]}
                  </span>
                ))}
                {unique.length === 0 && (
                  <span className="caps rounded-md bg-secondary px-2 py-1 text-[0.55rem] font-semibold text-muted-foreground">
                    Unassigned
                  </span>
                )}
              </div>

              <p className="mt-3 border-t border-border pt-2 text-[0.65rem] text-muted-foreground">
                {roles.length} fixture appointment{roles.length === 1 ? "" : "s"}
              </p>
            </article>
          );
        })}
      </section>
    </main>
  );
}
