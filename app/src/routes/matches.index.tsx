import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader } from "@/components/cricket/PageHeader";
import { MatchCard } from "@/components/cricket/MatchCard";
import { LiveStrip } from "@/components/cricket/LiveStrip";
import { fixtures } from "@/lib/cricket-data";
import type { Fixture } from "@/lib/cricket-types";

const title = "Matches";
const description = "Live, completed and upcoming fixtures with venue and weather metadata.";
const tabs = ["ALL", "LIVE", "COMPLETED", "UPCOMING"] as const;

export const Route = createFileRoute("/matches/")({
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
  component: MatchesPage,
});

function MatchesPage() {
  const [tab, setTab] = useState<(typeof tabs)[number]>("ALL");
  const list: Fixture[] = tab === "ALL" ? fixtures : fixtures.filter((f) => f.status === tab);

  return (
    <main className="min-h-screen bg-background pb-32">
      <PageHeader eyebrow="Category 03" title={title} blurb={description}>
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
      </PageHeader>

      <LiveStrip />

      <div className="mx-auto grid max-w-5xl gap-3 px-4 py-6 sm:grid-cols-2">
        {list.map((f) => (
          <MatchCard key={f.id} fixture={f} />
        ))}
        {list.length === 0 && (
          <p className="col-span-full rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            No fixtures in this state
          </p>
        )}
      </div>
    </main>
  );
}
