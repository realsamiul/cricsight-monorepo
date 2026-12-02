import { createFileRoute, Link } from "@tanstack/react-router";
import { Lightbulb, MapPin, Users } from "lucide-react";
import { PageHeader } from "@/components/cricket/PageHeader";
import { venueImage, venues } from "@/lib/venues";

const title = "Venues";
const description = "Every ground in the archive — match counts, location and live conditions.";

export const Route = createFileRoute("/venues/")({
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
  component: VenuesIndex,
});

function VenuesIndex() {
  return (
    <main className="min-h-screen bg-background pb-32">
      <PageHeader eyebrow="Category 04" title={title} blurb={description} />

      <section className="mx-auto grid max-w-5xl gap-3 px-4 py-6 sm:grid-cols-2">
        {venues.map((v) => {
          return (
            <Link
              key={v.id}
              to="/venues/$venueId"
              params={{ venueId: String(v.id) }}
              className="group overflow-hidden rounded-2xl border border-border bg-card transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="relative h-32 bg-navy">
                {(
                  <img
                    src={venueImage(v.name)}
                    alt={`${v.name}`}
                    loading="lazy"
                    className="h-full w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-105"
                  />
                )}
              </div>
              <div className="p-4">
                <h2 className="caps text-sm font-semibold text-card-foreground">{v.name}</h2>
                <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" />
                  {v.city}{v.country ? ` · ${v.country}` : ""}
                </p>
                <div className="mt-3 flex flex-wrap gap-2 text-[0.6rem]">
                  <span className="caps flex items-center gap-1 rounded-md bg-secondary px-2 py-1 font-semibold text-secondary-foreground">
                    <Users className="h-3 w-3" />
                    {v.matches} matches
                  </span>
                  {v.floodlight && (
                    <span className="caps flex items-center gap-1 rounded-md bg-strike px-2 py-1 font-bold text-navy">
                      <Lightbulb className="h-3 w-3" />
                      Floodlit
                    </span>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </section>
    </main>
  );
}

export function StadiumPlaceholder() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-navy">
      <svg viewBox="0 0 120 60" className="h-16 w-32 text-navy-foreground/30" aria-hidden>
        <ellipse cx="60" cy="34" rx="46" ry="20" fill="none" stroke="currentColor" strokeWidth="3" />
        <ellipse cx="60" cy="34" rx="28" ry="11" fill="none" stroke="currentColor" strokeWidth="2" />
        <rect x="56" y="28" width="8" height="12" fill="currentColor" opacity="0.6" />
        <path d="M14 20 L14 8 M106 20 L106 8" stroke="currentColor" strokeWidth="3" />
        <circle cx="14" cy="6" r="4" fill="currentColor" />
        <circle cx="106" cy="6" r="4" fill="currentColor" />
      </svg>
    </div>
  );
}
