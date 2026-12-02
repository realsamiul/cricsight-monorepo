import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useLocation } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

/**
 * Pixel page transition — the PowerPlay wipe, fixed.
 *
 * Three things made the original feel sluggish rather than crisp:
 *
 * 1. It never landed. The 48-block stagger finished at ~774ms but the overlay
 *    unmounted at 550ms, so the curtain was sliced off two-thirds through.
 *
 * 2. It started late. The trigger lived in an effect keyed on the new path, so
 *    the curtain only appeared after the route had already committed — a
 *    visible pause before anything happened.
 *
 * 3. It ran on wall-clock timers, so a slow route either cut the animation
 *    short or left the curtain hanging after it finished.
 *
 * Now it starts on intent (clicking an internal link), covers the route swap,
 * and retracts with the fill already in flight. Bounded at 420ms from the
 * click, with a hard safety net so it can never trap the user.
 */

const COLS = 8;
const ROWS = 5;
const STAGGER_S = 0.0075;
const BLOCK_S = 0.17;
const SETTLE_START_MS = 250;
const SETTLE_MS = 150;
const TOTAL_MS = 420;
const MIN_SHOW_MS = 380;
const MAX_HOLD_MS = 1600;

export function PixelPageTransition() {
  const location = useLocation();
  const reduceMotion = useReducedMotion();
  const [armed, setArmed] = useState(false);
  const [landed, setLanded] = useState(false);
  const targetPath = useRef<string | null>(null);
  const startedAt = useRef(0);

  // 1. Begin on intent, before the router does any work.
  useEffect(() => {
    if (reduceMotion) return;

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const anchor = (event.target as Element | null)?.closest?.("a");
      if (!anchor) return;

      const href = anchor.getAttribute("href");
      if (!href || !href.startsWith("/")) return;
      if (anchor.getAttribute("target") === "_blank") return;
      if (href.split("#")[0] === window.location.pathname.split("#")[0]) return;

      targetPath.current = href.split("#")[0] ?? null;
      startedAt.current = performance.now();
      setArmed(true);
      setLanded(false);
    };

    document.addEventListener("click", onClick, { capture: true, passive: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, [reduceMotion]);

  // 2. Notice the destination actually rendering.
  useEffect(() => {
    if (!armed) return;
    if (targetPath.current && location.pathname.split("#")[0] === targetPath.current) {
      setLanded(true);
    }
  }, [location.pathname, armed]);

  // 3. Retract once the route has landed, measured from the click so the whole
  //    move fits the budget rather than starting its clock late.
  useEffect(() => {
    if (!landed) return;
    const elapsed = performance.now() - startedAt.current;
    const remaining = Math.max(MIN_SHOW_MS - elapsed, TOTAL_MS - elapsed, 0);
    const done = window.setTimeout(() => {
      setArmed(false);
      setLanded(false);
      targetPath.current = null;
    }, remaining);
    return () => window.clearTimeout(done);
  }, [landed]);

  // 4. Safety net.
  useEffect(() => {
    if (!armed) return;
    const bail = window.setTimeout(() => {
      setArmed(false);
      setLanded(false);
      targetPath.current = null;
    }, MAX_HOLD_MS);
    return () => window.clearTimeout(bail);
  }, [armed]);

  const show = armed && !reduceMotion;

  if (reduceMotion) return null;

  return (
    <AnimatePresence>
      {show ? (
        <motion.div
          key="pixel-wipe"
          aria-hidden
          className="pointer-events-none fixed inset-0 z-[70] overflow-hidden"
          initial={false}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.1, ease: "linear" } }}
        >
          {/* Solid base so sub-pixel gaps never flash the page through. */}
          <div
            className="grid h-full w-full bg-[var(--foreground)]"
            style={{
              gridTemplateColumns: `repeat(${COLS}, 1fr)`,
              gridTemplateRows: `repeat(${ROWS}, 1fr)`,
            }}
          >
            {Array.from({ length: COLS * ROWS }).map((_, i) => {
              const col = i % COLS;
              const row = Math.floor(i / COLS);
              const delay = (col + row) * STAGGER_S;

              return (
                <motion.div
                  key={i}
                  className="bg-[var(--foreground)] will-change-transform"
                  style={{ transformOrigin: row % 2 === 0 ? "top" : "bottom" }}
                  initial={{ scaleY: 0, opacity: 0 }}
                  animate={{
                    scaleY: 1,
                    opacity: 1,
                    transition: { delay, duration: BLOCK_S, ease: [0.22, 1, 0.36, 1] },
                  }}
                />
              );
            })}
          </div>

          <motion.div
            className="absolute inset-0 bg-[var(--foreground)]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{
              delay: SETTLE_START_MS / 1000,
              duration: SETTLE_MS / 1000,
              ease: "linear",
            }}
          />
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
