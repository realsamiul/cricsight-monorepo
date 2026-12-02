import { AlertTriangle } from "lucide-react";
import { healthFor } from "@/lib/gcs-data";

export function DataHealthBadge({ entityKey }: { entityKey: string }) {
  const { warnings, gaps } = healthFor(entityKey);
  if (!warnings.length && !gaps.length) return null;

  return (
    <details className="group rounded-lg border border-dashed border-crimson/40 bg-crimson/5 px-3 py-2">
      <summary className="caps flex cursor-pointer list-none items-center gap-2 text-[0.6rem] font-bold text-crimson">
        <AlertTriangle className="h-3.5 w-3.5" />
        Incomplete data · {warnings.length + gaps.length}
      </summary>
      <ul className="mt-2 space-y-1 text-[0.7rem] text-muted-foreground">
        {warnings.map((w) => (
          <li key={w}>· {w}</li>
        ))}
        {gaps.map((g) => (
          <li key={g}>· gap: {g}</li>
        ))}
      </ul>
    </details>
  );
}
