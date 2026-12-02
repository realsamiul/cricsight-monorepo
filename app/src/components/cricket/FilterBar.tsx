export type FilterGroup = {
  key: string;
  label: string;
  options: { id: number | "all"; name: string }[];
  value: number | "all";
  onChange: (v: number | "all") => void;
};

export function FilterBar({ groups }: { groups: FilterGroup[] }) {
  return (
    <div className="space-y-3">
      {groups.map((g) => (
        <div key={g.key}>
          <p className="caps text-[0.55rem] text-navy-foreground/45">{g.label}</p>
          <div className="mt-1.5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {[{ id: "all" as const, name: "All" }, ...g.options].map((o) => {
              const active = g.value === o.id;
              return (
                <button
                  key={String(o.id)}
                  onClick={() => g.onChange(o.id)}
                  className={`caps shrink-0 rounded-full px-3.5 py-1.5 text-[0.6rem] font-semibold transition-colors ${
                    active
                      ? "bg-navy-foreground text-navy"
                      : "border border-navy-foreground/25 text-navy-foreground/70 hover:text-navy-foreground"
                  }`}
                >
                  {o.name}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
