import { Link, useRouterState } from "@tanstack/react-router";
import { Home, PlaySquare, Send, Search, User } from "lucide-react";
import { useState } from "react";
import { OverlayMenu } from "./OverlayMenu";

const items = [
  { to: "/", icon: Home, label: "Feed" },
  { to: "/reels", icon: PlaySquare, label: "Reels" },
  { to: "/search", icon: Search, label: "Search" },
  { to: "/profile", icon: User, label: "Profile" },
] as const;

export function BottomNav() {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  // slot order: 0 feed, 1 reels, 2 menu trigger, 3 search, 4 profile
  const slotFor = (to: string) => (to === "/" ? 0 : to === "/reels" ? 1 : to === "/search" ? 3 : 4);
  const active = menuOpen
    ? 2
    : slotFor(items.find((i) => (i.to === "/" ? pathname === "/" : pathname.startsWith(i.to)))?.to ?? "/");

  const iconClass =
    "relative z-10 flex h-14 w-14 items-center justify-center rounded-full text-navy-foreground/70 transition-transform duration-200 hover:text-navy-foreground active:scale-90";

  return (
    <>
      <OverlayMenu open={menuOpen} onClose={() => setMenuOpen(false)} />

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center pb-5">
        <nav
          aria-label="Primary"
          className="pointer-events-auto relative flex items-center gap-1 rounded-full border border-white/10 bg-black/40 p-2 shadow-[0_18px_50px_-18px_rgba(0,0,0,0.8)] backdrop-blur-md"
        >
          {/* sliding active indicator */}
          <span
            aria-hidden
            className="absolute left-2 top-2 h-14 w-14 rounded-full bg-white/12 transition-transform duration-[400ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{ transform: `translateX(calc(${active} * (3.5rem + 0.25rem)))` }}
          />

          <Link to="/" aria-label="Feed" className={iconClass}>
            <Home className="h-6 w-6" />
          </Link>
          <Link to="/reels" aria-label="Reels" className={iconClass}>
            <PlaySquare className="h-6 w-6" />
          </Link>

          <button
            type="button"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
            className={iconClass}
          >
            <Send className={`h-6 w-6 -rotate-12 transition-transform duration-300 ${menuOpen ? "rotate-90" : ""}`} />
            <span className="absolute bottom-3 right-3 h-2 w-2 rounded-full bg-crimson ring-2 ring-black/40" />
          </button>

          <Link to="/search" aria-label="Search" className={iconClass}>
            <Search className="h-6 w-6" />
          </Link>
          <Link to="/profile" aria-label="Profile" className={iconClass}>
            <User className="h-6 w-6" />
          </Link>

        </nav>
      </div>
    </>
  );
}
