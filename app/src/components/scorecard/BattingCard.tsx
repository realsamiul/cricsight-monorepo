import type { Batter, Extras } from "@/lib/scorecard-types";
import { PlayerAvatar } from "./PlayerAvatar";

function extrasLine(e: Extras) {
  const parts: string[] = [];
  if (e.bye) parts.push(`${e.bye}b`);
  if (e.leg_bye) parts.push(`${e.leg_bye}lb`);
  if (e.noball) parts.push(`${e.noball}nb`);
  if (e.wide) parts.push(`${e.wide}wd`);
  return `${e.total}${parts.length ? ` (${parts.join(", ")})` : ""}`;
}

type Props = {
  batters: Batter[];
  extras: Extras;
  score: number;
  wickets: number;
  overs: string;
  runRate: number;
  boundaries4: number;
  boundaries6: number;
};

export function BattingCard({
  batters,
  extras,
  score,
  wickets,
  overs,
  runRate,
  boundaries4,
  boundaries6,
}: Props) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-border text-[0.7rem] text-muted-foreground">
            <th className="caps px-4 py-3 text-left font-semibold">Batter</th>
            <th className="caps px-2 py-3 text-right font-semibold">R</th>
            <th className="caps px-2 py-3 text-right font-semibold">B</th>
            <th className="caps px-2 py-3 text-right font-semibold">0s</th>
            <th className="caps px-2 py-3 text-right font-semibold">4s</th>
            <th className="caps px-2 py-3 text-right font-semibold">6s</th>
            <th className="caps px-4 py-3 text-right font-semibold">SR</th>
          </tr>
        </thead>
        <tbody>
          {batters.map((b) => {
            const sr = b.ball ? ((b.score / b.ball) * 100).toFixed(2) : "0.00";
            return (
              <tr
                key={b.id}
                className={`border-b border-border/70 ${b.notOut ? "bg-strike/60" : ""}`}
              >
                <td className="px-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <PlayerAvatar name={b.name} src={b.avatar} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`caps text-[0.78rem] ${b.notOut ? "font-bold text-foreground" : "font-semibold text-foreground"}`}
                        >
                          {b.name}
                        </span>
                        {b.captain && (
                          <span className="rounded-sm bg-navy px-1 py-px text-[0.6rem] font-bold text-navy-foreground">
                            C
                          </span>
                        )}
                        {b.keeper && (
                          <span className="rounded-sm bg-secondary px-1 py-px text-[0.6rem] font-bold text-secondary-foreground">
                            WK
                          </span>
                        )}
                        {b.hand && (
                          <span
                            className={`rounded-sm px-1.5 py-px text-[0.6rem] font-bold ${
                              b.hand === "LHB"
                                ? "bg-crimson text-crimson-foreground"
                                : "bg-navy text-navy-foreground"
                            }`}
                          >
                            {b.hand}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-[0.7rem] text-muted-foreground">
                        {b.notOut ? "not out" : b.dismissal}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-2 py-3 text-right font-bold tabular-nums">{b.score}</td>
                <td className="px-2 py-3 text-right tabular-nums text-muted-foreground">{b.ball}</td>
                <td className="px-2 py-3 text-right tabular-nums text-muted-foreground">
                  {b.dots ?? "-"}
                </td>
                <td className="px-2 py-3 text-right tabular-nums">{b.four_x}</td>
                <td className="px-2 py-3 text-right tabular-nums">{b.six_x}</td>
                <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">{sr}</td>
              </tr>
            );
          })}
          <tr className="border-b border-border/70">
            <td className="px-4 py-3">
              <span className="caps text-[0.72rem] font-bold">Extras</span>
              <p className="mt-0.5 text-[0.7rem] text-muted-foreground">{extrasLine(extras)}</p>
            </td>
            <td className="px-2 py-3 text-right font-bold tabular-nums">{extras.total}</td>
            <td colSpan={5} />
          </tr>
        </tbody>
      </table>

      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 bg-navy px-4 py-3 text-navy-foreground sm:flex sm:justify-between">
        <div className="caps min-w-0 text-[0.72rem] font-bold">
          Total
          <span className="ml-3 font-semibold opacity-90">
            {score}/{wickets} in {overs} Ov @ {runRate.toFixed(2)} RR
          </span>
        </div>
        <div className="caps flex shrink-0 gap-4 text-[0.7rem] font-semibold">
          <span>4s {boundaries4}</span>
          <span>6s {boundaries6}</span>
        </div>
      </div>
    </div>
  );
}
