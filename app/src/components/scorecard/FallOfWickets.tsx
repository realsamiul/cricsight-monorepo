import type { FallOfWicket } from "@/lib/scorecard-types";

export function FallOfWickets({ fow }: { fow: FallOfWicket[] }) {
  return (
    <div className="px-4 py-5">
      <h3 className="caps text-[0.72rem] font-bold text-crimson">Fall of Wickets</h3>
      <ol className="mt-4 flex gap-3 overflow-x-auto pb-2">
        {fow.map((w) => (
          <li key={w.wicket} className="flex w-24 shrink-0 flex-col items-center text-center">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-crimson text-sm font-bold tabular-nums text-crimson-foreground">
              {w.score}
            </span>
            <span className="caps mt-2 text-[0.6rem] font-semibold leading-tight">{w.batter}</span>
            <span className="mt-0.5 text-[0.6rem] text-muted-foreground">{w.over} Ov</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
