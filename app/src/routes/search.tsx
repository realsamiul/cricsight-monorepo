import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { SearchDrawer } from "@/components/search/SearchDrawer";
import { PageHeader } from "@/components/cricket/PageHeader";

const title = "Search";
const description = "Global search across players, teams, venues and officials via id_registry.";

export const Route = createFileRoute("/search")({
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
  component: SearchPage,
});

function SearchPage() {
  const [open, setOpen] = useState(true);
  const navigate = useNavigate();

  return (
    <main className="min-h-screen bg-background pb-32">
      <PageHeader eyebrow="Category 08" title={title} blurb={description}>
        <button
          onClick={() => setOpen(true)}
          className="caps mt-6 rounded-full bg-navy-foreground px-5 py-2 text-[0.6rem] font-bold text-navy"
        >
          Open search drawer
        </button>
      </PageHeader>

      <section className="mx-auto max-w-4xl px-4 py-6 text-sm text-muted-foreground">
        <p>
          Entity resolution runs against the canonical ID registry. Collided records surface their
          suffix (-2, -3) in the subtitle so duplicates stay distinguishable.
        </p>
      </section>

      <SearchDrawer
        open={open}
        onClose={() => {
          setOpen(false);
          void navigate({ to: "/" });
        }}
      />
    </main>
  );
}
