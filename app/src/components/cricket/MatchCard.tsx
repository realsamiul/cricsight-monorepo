import { Link } from "@tanstack/react-router";
import { Cloud, CloudRain, MapPin, Sun } from "lucide-react";
import type { Fixture } from "@/lib/cricket-types";
import { flagFor, formatStart } from "@/lib/cricket-data";

const weatherIcon = { sun: Sun, cloud: Cloud, rain: CloudRain } as const;

export function MatchCard({ fixture }: { fixture: Fixture }) {
  const WIcon = fixture.weather_report ? weatherIcon[fixture.weather_report.icon as keyof typeof weatherIcon] : null;

  return (
    <article className="rounded-2xl border border-border bg-card p-4 shadow-sm transition-transform duration-200 hover:-translate-y-0.5">
      <div className="flex items-center gap-2">
        <StatusPill status={fixture.status} />
        <span className="caps rounded-md bg-navy px-2 py-1 text-[0.6rem] font-semibold text-navy-foreground">
          {fixture.type}
        </span>
        <span className="caps text-[0.6rem] text-muted-foreground">{fixture.venue?.city ?? ""}</span>
        {WIcon && fixture.weather_report && (
          <span className="ml-auto flex items-center gap-1 rounded-full bg-secondary px-2 py-1 text-[0.65rem] text-secondary-foreground">
            <WIcon className="h-3.5 w-3.5" />
            {fixture.weather_report.temp}°C
          </span>
        )}
      </div>

      <div className="mt-4 space-y-2">
        {[fixture.localteam, fixture.visitorteam].map((t) => (
          <div key={t.code} className="flex items-center gap-3">
            <span aria-hidden className="text-lg">
              {flagFor(t.code)}
            </span>
            <span className="caps text-sm font-semibold text-card-foreground">{t.code}</span>
            <span className="truncate text-xs text-muted-foreground">{t.name}</span>
            <span className="ml-auto text-sm font-semibold tabular-nums text-card-foreground">
              {t.score ?? "—"}
            </span>
          </div>
        ))}
      </div>

      {fixture.note && (
        <p className="caps mt-3 text-[0.65rem] font-semibold text-crimson">{fixture.note}</p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border pt-3 text-[0.7rem] text-muted-foreground">
        <span className="flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5" />
          {fixture.venue?.name ?? "Venue TBC"}{fixture.venue ? `, ${fixture.venue.city}` : ""}
        </span>
        <span className="tabular-nums">{formatStart(fixture.starting_at)}</span>
        <Link
          to="/matches/$fixtureId"
          params={{ fixtureId: String(fixture.id) }}
          className="caps ml-auto text-[0.65rem] font-semibold text-navy hover:opacity-70"
        >
          Match centre →
        </Link>

      </div>
    </article>
  );
}

export function StatusPill({ status }: { status: Fixture["status"] }) {
  if (status === "LIVE")
    return (
      <span className="caps inline-flex items-center gap-1.5 rounded-md bg-crimson px-2 py-1 text-[0.6rem] font-bold text-crimson-foreground">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-crimson-foreground opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-crimson-foreground" />
        </span>
        Live
      </span>
    );

  return (
    <span
      className={`caps rounded-md px-2 py-1 text-[0.6rem] font-bold ${
        status === "COMPLETED"
          ? "bg-secondary text-secondary-foreground"
          : "border border-navy/25 text-navy"
      }`}
    >
      {status}
    </span>
  );
}
