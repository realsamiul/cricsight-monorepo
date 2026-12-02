import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Radio } from "lucide-react";
import { flagFor } from "@/lib/cricket-data";

/**
 * Live strip — reads /api/live, which proxies Sportmonks server-side so the
 * token never reaches the browser. Polls every 30s and degrades silently: if
 * the provider is down or the key expires, the strip disappears rather than
 * showing an error in the middle of the page.
 */

type LiveInnings = { teamId: number; score: number; wickets: number; overs: number };

type LiveMatch = {
  id: number;
  name: string;
  type: string;
  status: string;
  note: string | null;
  startingAt: string;
  localTeam: { id: number; name: string; code: string; image: string | null };
  visitorTeam: { id: number; name: string; code: string; image: string | null };
  innings: LiveInnings[];
};

const POLL_MS = 30_000;

export function LiveStrip() {
  const [matches, setMatches] = useState<LiveMatch[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;

    const load = async () => {
      try {
        const res = await fetch("/api/live", { headers: { Accept: "application/json" } });
        if (!res.ok) throw new Error(String(res.status));
        const json = (await res.json()) as { matches?: LiveMatch[] };
        if (alive) {
          setMatches(json.matches ?? []);
          setFailed(false);
        }
      } catch {
        if (alive) setFailed(true);
      }
    };

    void load();
    const id = window.setInterval(load, POLL_MS);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, []);

  if (failed || !matches || matches.length === 0) return null;

  return (
    <section className="border-b border-border bg-surface">
      <div className="mx-auto max-w-5xl px-4 py-4">
        <div className="flex items-center gap-2">
          <Radio className="h-3.5 w-3.5 text-crimson" />
          <h2 className="caps text-[0.6rem] font-bold text-foreground">Live now</h2>
          <span className="caps text-[0.55rem] text-muted-foreground">
            {matches.length} match{matches.length === 1 ? "" : "es"}
          </span>
        </div>

        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {matches.slice(0, 4).map((m) => {
            const byTeam = (id: number) => m.innings.filter((i) => i.teamId === id);
            const codeOf = (code: string) => code || "—";
            return (
              <li key={m.id}>
                <Link
                  to="/live/$fixtureId"
                  params={{ fixtureId: String(m.id) }}
                  className="block rounded-xl border border-border bg-card px-3 py-2.5 transition-colors hover:border-navy/40"
                >
                  <div className="flex items-center gap-2 text-[0.55rem] uppercase text-muted-foreground">
                    <span className="rounded bg-crimson px-1.5 py-0.5 font-bold text-crimson-foreground">
                      {/finish|result|abandon|cancel/i.test(m.status) ? "Result" : "Live"}
                    </span>
                    <span>{m.type}</span>
                    <span className="ml-auto truncate normal-case">{m.status}</span>
                  </div>

                  {[m.localTeam, m.visitorTeam].map((t) => {
                    const inn = byTeam(t.id);
                    const last = inn[inn.length - 1];
                    return (
                      <div key={t.id} className="mt-1.5 flex items-center gap-2">
                        <span aria-hidden>{flagFor(t.code)}</span>
                        <span className="caps w-10 shrink-0 text-[0.65rem] font-bold text-card-foreground">
                          {codeOf(t.code)}
                        </span>
                        <span className="truncate text-xs text-muted-foreground">{t.name}</span>
                        <span className="ml-auto shrink-0 text-sm font-semibold tabular-nums text-card-foreground">
                          {last ? `${last.score}/${last.wickets}` : "—"}
                          {last ? (
                            <span className="ml-1 text-[0.65rem] font-normal text-muted-foreground">
                              ({last.overs})
                            </span>
                          ) : null}
                        </span>
                      </div>
                    );
                  })}

                  {m.note && (
                    <p className="caps mt-1.5 truncate text-[0.55rem] font-semibold text-crimson">
                      {m.note}
                    </p>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
