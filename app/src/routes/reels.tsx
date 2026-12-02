import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronUp } from "lucide-react";
import { FeedCard } from "@/components/feed/FeedCard";
import { feedFilters, feedItems } from "@/lib/feed-data";
import { useBookmarks } from "@/hooks/useBookmarks";

const title = "Reels";
const description =
  "Swipe through cricket clips and archive stats. Video autoplays as you scroll.";

export const Route = createFileRoute("/reels")({
  head: () => ({
    meta: [
      { title: `${title} — Cricket Match Centre` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} — Cricket Match Centre` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ReelsPage,
});

function ReelsPage() {
  const [filter, setFilter] = useState<string>("all");
  const { toggle, isSaved } = useBookmarks();

  // Which card is occupying the viewport. Only that one is allowed to play —
  // running several video decoders at once is what makes these feeds janky.
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const items = useMemo(
    () => (filter === "all" ? feedItems : feedItems.filter((i) => i.type === filter)),
    [filter],
  );

  // Reset to the top when the filter changes, otherwise the observer reports
  // an index that no longer exists.
  useEffect(() => {
    setActiveIndex(0);
    cardRefs.current = [];
    scrollerRef.current?.scrollTo({ top: 0, behavior: "auto" });
  }, [filter]);

  useEffect(() => {
    const root = scrollerRef.current;
    if (!root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        // Pick the entry covering the most of the viewport.
        let best: IntersectionObserverEntry | null = null;
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          if (!best || e.intersectionRatio > best.intersectionRatio) best = e;
        }
        if (best) {
          const idx = Number((best.target as HTMLElement).dataset['index']);
          if (!Number.isNaN(idx)) setActiveIndex(idx);
        }
      },
      { root, threshold: [0.25, 0.5, 0.75, 0.95] },
    );

    for (const el of cardRefs.current) el && observer.observe(el);
    return () => observer.disconnect();
  }, [items]);

  // Keyboard navigation, which is what makes a snap feed usable on desktop.
  const step = useCallback(
    (dir: 1 | -1) => {
      const next = Math.min(Math.max(activeIndex + dir, 0), items.length - 1);
      cardRefs.current[next]?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    [activeIndex, items.length],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === "PageDown") {
        e.preventDefault();
        step(1);
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        step(-1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step]);

  return (
    <main className="textured grain-overlay relative h-[100dvh] overflow-hidden">
      <header className="absolute inset-x-0 top-0 z-20 flex flex-col gap-3 bg-gradient-to-b from-black/80 to-transparent px-4 pb-8 pt-5">
        <div className="flex items-center gap-3">
          <h1 className="font-logo text-sm tracking-widest text-white">CRICKET REELS</h1>
        </div>

        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {feedFilters.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                aria-pressed={active}
                className={`caps shrink-0 rounded-full px-4 py-2 text-[0.6rem] font-bold transition-colors duration-200 ${
                  active
                    ? "bg-white text-black"
                    : "border border-white/20 bg-white/5 text-white/70 hover:text-white"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </header>

      <div
        ref={scrollerRef}
        className="no-scrollbar flex h-full snap-y snap-mandatory flex-col overflow-y-scroll overscroll-y-contain scroll-smooth"
      >
        {items.map((item, i) => (
          <div
            key={item.id}
            data-index={i}
            ref={(el) => {
              cardRefs.current[i] = el;
            }}
            className="h-full w-full shrink-0"
          >
            <FeedCard
              item={item}
              active={i === activeIndex}
              saved={isSaved(item.id)}
              canSave
              onToggleSave={toggle}
            />
          </div>
        ))}
      </div>

      {items.length > 1 && (
        <p className="caps pointer-events-none absolute bottom-24 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 text-[0.55rem] text-white/45">
          <ChevronUp className="h-3 w-3 animate-bounce" />
          Swipe for more
        </p>
      )}
    </main>
  );
}
