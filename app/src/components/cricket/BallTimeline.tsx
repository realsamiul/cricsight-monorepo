import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { ballPlayers, oversOf, type Delivery } from "@/lib/gcs-data";

function eventBadge(b: Delivery) {
  const s = b.score;
  if (s.out) return { label: "W", cls: "bg-crimson text-crimson-foreground" };
  if (s.six) return { label: "6", cls: "bg-navy text-navy-foreground" };
  if (s.four) return { label: "4", cls: "bg-navy/85 text-navy-foreground" };
  if (s.wide) return { label: "WD", cls: "bg-strike text-navy" };
  if (s.noball) return { label: "NB", cls: "bg-strike text-navy" };
  if (s.leg_bye) return { label: "LB", cls: "bg-secondary text-secondary-foreground" };
  if (s.bye) return { label: "B", cls: "bg-secondary text-secondary-foreground" };
  if (s.runs === 0) return { label: "•", cls: "bg-secondary text-muted-foreground" };
  return { label: String(s.runs), cls: "bg-secondary text-secondary-foreground" };
}

export function BallTimeline({ deliveries }: { deliveries: Delivery[] }) {
  const overs = oversOf(deliveries);
  const [open, setOpen] = useState<number[]>(overs[0] ? [overs[0][0]] : []);
  const toggle = (o: number) =>
    setOpen((p) => (p.includes(o) ? p.filter((x) => x !== o) : [...p, o]));

  return (
    <div className="space-y-3">
      {overs.map(([over, balls]) => {
        const runs = balls.reduce((a, b) => a + b.score.runs, 0);
        const wkts = balls.filter((b) => b.score.out).length;
        const isOpen = open.includes(over);

        return (
          <section key={over} className="overflow-hidden rounded-xl border border-border bg-card">
            <button
              onClick={() => toggle(over)}
              className="flex w-full items-center gap-3 px-4 py-3 text-left"
            >
              <span className="caps rounded-md bg-navy px-2 py-1 text-[0.6rem] font-bold text-navy-foreground">
                Over {over + 1}
              </span>
              <span className="flex items-center gap-1">
                {balls.map((b) => {
                  const e = eventBadge(b);
                  return (
                    <span
                      key={b.id}
                      className={`flex h-6 w-6 items-center justify-center rounded-full text-[0.6rem] font-bold ${e.cls}`}
                    >
                      {e.label}
                    </span>
                  );
                })}
              </span>
              <span className="caps ml-auto hidden text-[0.65rem] font-semibold text-muted-foreground sm:block">
                {runs} run{runs === 1 ? "" : "s"}
                {wkts ? ` · ${wkts} wkt` : ""}
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
              />
            </button>

            <div
              className={`grid transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
              }`}
            >
              <div className="overflow-hidden">
                <ul className="divide-y divide-border border-t border-border">
                  {balls.map((b) => {
                    const e = eventBadge(b);
                    const onCrease = b.batsman_id === b.batsman_one_on_creeze_id; // W6
                    return (
                      <li key={b.id} className="flex items-center gap-3 px-4 py-3">
                        <span className="w-10 shrink-0 text-xs font-semibold tabular-nums text-muted-foreground">
                          {b.ball.toFixed(1)}
                        </span>
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[0.65rem] font-bold ${e.cls}`}
                        >
                          {e.label}
                        </span>
                        <span className="min-w-0">
                          <span className="flex items-center gap-1.5">
                            <span className="caps truncate text-xs font-semibold text-card-foreground">
                              {b.batsman ?? ballPlayers[b.batsman_id]}
                            </span>
                            {onCrease && (
                              <span
                                title="On crease"
                                className="caps rounded bg-strike px-1.5 py-0.5 text-[0.5rem] font-bold text-navy"
                              >
                                On crease
                              </span>
                            )}
                          </span>
                          <span className="block truncate text-[0.7rem] text-muted-foreground">
                            {b.score.name ??
                              `${b.bowler ?? ballPlayers[b.bowler_id]} to ${b.batsman ?? ballPlayers[b.batsman_id]}`}
                          </span>
                        </span>
                        <span className="caps ml-auto shrink-0 text-[0.6rem] text-muted-foreground">
                          {b.bowler ?? ballPlayers[b.bowler_id]}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
