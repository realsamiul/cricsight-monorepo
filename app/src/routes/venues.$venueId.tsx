import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { CalendarDays, Lightbulb, MapPin, Users } from "lucide-react";
import { DataHealthBadge } from "@/components/cricket/DataHealthBadge";
import { StadiumPlaceholder } from "@/routes/venues.index";
import {
  fixtureOfficials,
  officialById,
  officialRoleLabels,
  type OfficialRole,
} from "@/lib/gcs-data";
import { fixtures } from "@/lib/cricket-data";
import { describeWeather, hasCoords, venueById, weatherDemo } from "@/lib/venues";
import { Cloud, CloudRain, Sun } from "lucide-react";

export const Route = createFileRoute("/venues/$venueId")({
  head: ({ params }) => {
    const v = venueById(Number(params.venueId));
    const title = v ? `${v.name}, ${v.city} — Venue Profile` : "Venue — Cricket Match Centre";
    const description = v
      ? `${v.name} in ${v.city}: capacity, floodlights, pitch profile and scheduled fixtures.`
      : "Venue profile.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(v?.image_path
          ? [
              { property: "og:image", content: v.image_path },
              { name: "twitter:image", content: v.image_path },
            ]
          : []),
        ...(v ? [] : [{ name: "robots", content: "noindex" }]),
      ],
      links: v
        ? [
            {
              rel: "canonical",
              href: `https://architect-ai-ui.lovable.app/venues/${params.venueId}`,
            },
          ]
        : [],
      scripts: v
        ? [
            {
              type: "application/ld+json",
              children: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "StadiumOrArena",
                name: v.name,
                ...(v.image_path ? { image: v.image_path } : {}),
                ...(v.capacity ? { maximumAttendeeCapacity: v.capacity } : {}),
                address: { "@type": "PostalAddress", addressLocality: v.city },
              }),
            },
          ]
        : [],
    };
  },

  loader: ({ params }) => {
    if (!venueById(Number(params.venueId))) throw notFound();
    return null;
  },
  component: VenueDetail,
});

function VenueDetail() {
  const { venueId } = Route.useParams();
  const venue = venueById(Number(venueId));
  if (!venue) return null;

  const here = fixtures.filter((f) => f.venue?.name === venue.name);
  const wx = venue.name === weatherDemo.venue ? weatherDemo : null;
  const cond = wx ? describeWeather(wx.data.current.weather_code) : null;
  const WIcon = cond ? { sun: Sun, cloud: Cloud, rain: CloudRain }[cond.icon] : null;

  const meta: [string, string][] = [
    ["Country", venue.country ?? "Unknown"],
    ["City", venue.city || "—"],
    ["Matches", String(venue.matches)],
    ["Coordinates", hasCoords(venue) ? `${venue.latitude?.toFixed(2)}, ${venue.longitude?.toFixed(2)}` : "—"],
  ];

  return (
    <main className="min-h-screen bg-background pb-32">
      <header className="relative h-64 overflow-hidden bg-navy sm:h-80">
        {venue.image_path ? (
          <img
            src={venue.image_path}
            alt={`${venue.name} in ${venue.city}`}
            className="h-full w-full object-cover"
          />
        ) : (
          <StadiumPlaceholder />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/60 to-transparent" />

        <div className="absolute inset-x-0 bottom-0 px-6 pb-6 text-navy-foreground sm:px-10">
          <Link to="/venues" className="caps text-[0.65rem] opacity-70 hover:opacity-100">
            ← Venues
          </Link>
          <h1 className="caps mt-2 text-3xl font-bold sm:text-4xl">{venue.name}</h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm opacity-75">
            <MapPin className="h-4 w-4" />
            {venue.city}{venue.country ? ` · ${venue.country}` : ""}
          </p>
          <div className="mt-3 flex flex-wrap gap-2 text-[0.6rem]">
            <span className="caps flex items-center gap-1 rounded-md bg-navy-foreground/15 px-2 py-1 font-semibold">
              <Users className="h-3 w-3" />
              {venue.matches} matches
            </span>
            {wx && WIcon && cond && (
              <span className="caps flex items-center gap-1 rounded-md bg-strike px-2 py-1 font-bold text-navy">
                <WIcon className="h-3 w-3" />
                {Math.round(wx.data.current.temperature_2m)}°C · {cond.label}
              </span>
            )}
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-4xl px-4 py-6">
        <DataHealthBadge entityKey={`venue-${venue.id}`} />

        <h2 className="caps mt-4 text-sm font-bold text-foreground">Ground metadata</h2>
        <dl className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-3">
          {meta.map(([k, v]) => (
            <div key={k} className="bg-card px-4 py-3">
              <dt className="caps text-[0.55rem] text-muted-foreground">{k}</dt>
              <dd className="mt-1 text-sm font-semibold text-card-foreground">{v}</dd>
            </div>
          ))}
        </dl>

        {wx && (
          <div className="mt-4 rounded-xl border border-border bg-card p-4">
            <div className="flex items-center justify-between">
              <p className="caps text-[0.6rem] font-bold text-card-foreground">Conditions now</p>
              <p className="caps text-[0.55rem] text-muted-foreground">Open-Meteo</p>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ["Temp", `${Math.round(wx.data.current.temperature_2m)}°C`],
                ["Wind", `${Math.round(wx.data.current.wind_speed_10m)} km/h`],
                ["Rain now", `${wx.data.current.precipitation} mm`],
                ["Rain chance", `${wx.data.daily.precipitation_probability_max?.[0] ?? 0}%`],
              ].map(([k, v]) => (
                <div key={k}>
                  <p className="caps text-[0.5rem] text-muted-foreground">{k}</p>
                  <p className="mt-0.5 text-lg font-semibold tabular-nums text-card-foreground">{v}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <h2 className="caps mt-8 text-sm font-bold text-foreground">Fixtures at this ground</h2>
        <div className="mt-3 space-y-2">
          {here.map((f) => {
            const offs = fixtureOfficials[f.id];
            return (
              <article key={f.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-center gap-2">
                  <span className="caps rounded-md bg-navy px-2 py-1 text-[0.6rem] font-bold text-navy-foreground">
                    {f.type}
                  </span>
                  <span className="caps text-xs font-semibold text-card-foreground">
                    {f.localteam.code} v {f.visitorteam.code}
                  </span>
                  <span className="ml-auto flex items-center gap-1 text-[0.7rem] text-muted-foreground">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {f.starting_at.slice(0, 10)}
                  </span>
                </div>
                {offs && (
                  <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[0.7rem] text-muted-foreground">
                    {(Object.keys(officialRoleLabels) as OfficialRole[]).map((role) => (
                      <span key={role}>
                        <span className="caps text-[0.55rem]">{officialRoleLabels[role]}</span>{" "}
                        {officialById(offs[role])?.fullname ?? "TBC"}
                      </span>
                    ))}
                  </p>
                )}
              </article>
            );
          })}
          {here.length === 0 && (
            <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              No scheduled fixtures
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
