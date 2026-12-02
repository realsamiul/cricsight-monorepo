import { Link } from "@tanstack/react-router";
import { useEffect } from "react";

type MenuLink = {
  label: string;
  to: string;
  meta: string;
  count?: string;
};

const links: MenuLink[] = [
  { label: "Matches", to: "/matches", meta: "Fixtures & results", count: "03" },
  { label: "Standings", to: "/standings", meta: "Points tables & series", count: "07" },
  { label: "Teams & Rosters", to: "/teams", meta: "Squads & player lists", count: "02" },
  { label: "Players", to: "/players", meta: "Career dashboards", count: "01" },
  { label: "Rankings", to: "/rankings", meta: "ICC team rankings", count: "06" },
  { label: "Venues", to: "/venues", meta: "Stadiums & capacity", count: "04" },
  { label: "Officials", to: "/officials", meta: "Referees & umpires", count: "05" },
];

export function OverlayMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return (
    <div
      aria-hidden={!open}
      className={`fixed inset-0 z-50 transition-[opacity,visibility] duration-500 ${
        open ? "visible opacity-100" : "invisible opacity-0"
      }`}
    >
      {/* curtain */}
      <div
        className={`absolute inset-0 origin-top bg-navy transition-transform duration-[600ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
          open ? "scale-y-100" : "scale-y-0"
        }`}
      />

      <div
        className={`relative flex h-full flex-col px-6 pb-10 pt-7 text-navy-foreground transition-all duration-500 delay-150 sm:px-10 ${
          open ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
        }`}
      >
        <div className="flex items-start justify-between">
          <span className="font-logo text-sm tracking-widest">CRIC</span>
          <button
            onClick={onClose}
            className="caps text-xs text-navy-foreground/80 transition-colors hover:text-navy-foreground"
          >
            Close
          </button>
        </div>

        <p className="caps mt-10 text-[0.65rem] text-navy-foreground/50">Navigate</p>
        <div className="mt-3 h-px w-full bg-navy-foreground/20" />

        <nav className="mt-6 flex flex-1 flex-col gap-1 overflow-y-auto">
          {links.map((l, i) => (
            <Link
              key={l.to}
              to={l.to}
              onClick={onClose}
              style={{ transitionDelay: open ? `${220 + i * 55}ms` : "0ms" }}
              className={`group flex items-baseline gap-3 transition-all duration-500 ${
                open ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
              }`}
            >
              <span className="caps text-[8vw] font-medium leading-[1.08] tracking-tight transition-opacity group-hover:opacity-60 sm:text-5xl">
                {l.label}
              </span>
              {l.count && (
                <sup className="text-[0.6rem] text-navy-foreground/45">{l.count}</sup>
              )}
              <span className="ml-auto hidden text-[0.65rem] text-navy-foreground/40 sm:block">
                {l.meta}
              </span>
            </Link>
          ))}
        </nav>

        <footer
          className={`mt-8 grid gap-4 border-t border-navy-foreground/15 pt-6 text-[0.7rem] text-navy-foreground/60 transition-all duration-500 delay-500 sm:grid-cols-3 ${
            open ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
          }`}
        >
          <div>
            <p className="caps text-[0.6rem] text-navy-foreground/40">Support</p>
            <p className="mt-1">support@matchcentre.cric</p>
            <p>+1 786.433.2500</p>
          </div>
          <div>
            <p className="caps text-[0.6rem] text-navy-foreground/40">Data</p>
            <p className="mt-1">id_registry.json master index</p>
            <p>Updated live · GCS silos</p>
          </div>
          <div className="sm:text-right">
            <p className="caps text-[0.6rem] text-navy-foreground/40">Legal</p>
            <p className="mt-1">© {new Date().getFullYear()} Match Centre</p>
            <p>Privacy · Terms</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
