import type { Bowler } from "@/lib/scorecard-types";
import { PlayerAvatar } from "./PlayerAvatar";

const cols = ["O", "MD", "R", "W", "ECO", "0s", "4s", "6s", "WD", "NB"];

export function BowlingCard({ bowlers }: { bowlers: Bowler[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[680px] border-collapse text-sm">
        <thead>
          <tr className="border-y border-border text-[0.7rem] text-muted-foreground">
            <th className="caps px-4 py-3 text-left font-semibold">Bowler</th>
            {cols.map((c) => (
              <th key={c} className="caps px-2 py-3 text-right font-semibold last:pr-4">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {bowlers.map((b) => (
            <tr key={b.id} className="border-b border-border/70">
              <td className="px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <PlayerAvatar name={b.name} src={b.avatar} className="h-8 w-8" />
                  <span className="caps truncate text-[0.75rem] font-semibold">{b.name}</span>
                </div>
              </td>
              <td className="px-2 py-3 text-right tabular-nums">{b.overs.toFixed(1)}</td>
              <td className="px-2 py-3 text-right tabular-nums text-muted-foreground">
                {b.medians}
              </td>
              <td className="px-2 py-3 text-right tabular-nums">{b.runs}</td>
              <td className="px-2 py-3 text-right font-bold tabular-nums">{b.wickets}</td>
              <td className="px-2 py-3 text-right tabular-nums text-muted-foreground">
                {b.rate.toFixed(2)}
              </td>
              <td className="px-2 py-3 text-right tabular-nums text-muted-foreground">
                {b.dots ?? 0}
              </td>
              <td className="px-2 py-3 text-right tabular-nums text-muted-foreground">
                {b.four_x ?? 0}
              </td>
              <td className="px-2 py-3 text-right tabular-nums text-muted-foreground">
                {b.six_x ?? 0}
              </td>
              <td className="px-2 py-3 text-right tabular-nums text-muted-foreground">
                {b.wides ?? 0}
              </td>
              <td className="px-2 py-3 pr-4 text-right tabular-nums text-muted-foreground">
                {b.noballs ?? 0}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
