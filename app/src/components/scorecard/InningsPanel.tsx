import { useState } from "react";
import { ChevronUp } from "lucide-react";
import type { Innings } from "@/lib/scorecard-types";
import { BattingCard } from "./BattingCard";
import { BowlingCard } from "./BowlingCard";
import { FallOfWickets } from "./FallOfWickets";

export function InningsPanel({
  innings,
  defaultOpen = false,
}: {
  innings: Innings;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-4 text-left transition-colors hover:bg-row-alt sm:px-5"
      >
        <h2 className="caps min-w-0 truncate text-[0.85rem] font-bold text-navy sm:text-base">
          {innings.team} — {innings.label}
        </h2>
        <div className="flex shrink-0 items-center gap-2">
          <span className="text-lg font-bold tabular-nums text-navy">
            {innings.score}/{innings.wickets}
          </span>
          <span className="text-xs tabular-nums text-muted-foreground">
            ({innings.runRate.toFixed(2)}) {innings.overs} Ov
          </span>
          <ChevronUp
            className={`h-4 w-4 text-muted-foreground transition-transform ${open ? "" : "rotate-180"}`}
          />
        </div>
      </button>

      {open && (
        <div className="border-t-2 border-navy">
          <BattingCard
            batters={innings.batters}
            extras={innings.extras}
            score={innings.score}
            wickets={innings.wickets}
            overs={innings.overs}
            runRate={innings.runRate}
            boundaries4={innings.boundaries4}
            boundaries6={innings.boundaries6}
          />

          {innings.didNotBat.length > 0 && (
            <p className="border-b border-border px-4 py-4 text-[0.75rem] text-muted-foreground">
              <span className="caps font-bold text-foreground">Did not bat: </span>
              {innings.didNotBat.join(", ")}
            </p>
          )}

          <FallOfWickets fow={innings.fow} />
          <BowlingCard bowlers={innings.bowlers} />
        </div>
      )}
    </section>
  );
}
