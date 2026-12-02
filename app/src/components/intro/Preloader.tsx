import { useEffect, useState } from "react";

import { startCrowdAmbience } from "./crowd-audio";

/**
 * Self-hosted frames.
 *
 * These used to resolve to Lovable's asset service via
 * `/__l5e/assets-v1/<uuid>/IMG_xxxx.jpg`, which 404s anywhere that isn't
 * Lovable's platform — so the intro rendered as five blank panels.
 * The files now live in `public/intro/` and load from our own origin.
 * Credits: src/data/intro-credits.json (Unsplash licence).
 */
const FRAMES = [
  { src: "/intro/frame-0.jpg", caption: "Timber" },
  { src: "/intro/frame-1.jpg", caption: "Pace like fire" },
  { src: "/intro/frame-2.jpg", caption: "Ducked" },
  { src: "/intro/frame-3.jpg", caption: "Chin music" },
  { src: "/intro/frame-4.jpg", caption: "Front row seat" },
];

const FRAME_MS = 420;
const OUT_MS = 620;
const TOTAL_MS = FRAMES.length * FRAME_MS;

export function Preloader({ onDone }: { onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [ready, setReady] = useState(false);

  // Wait until all frames are decoded so the reel never cuts to black.
  useEffect(() => {
    let cancelled = false;
    const fallback = window.setTimeout(() => !cancelled && setReady(true), 2500);
    Promise.all(
      FRAMES.map(
        (frame) =>
          new Promise<void>((resolve) => {
            const img = new Image();
            img.onload = () => resolve();
            img.onerror = () => resolve();
            img.src = frame.src;
          }),
      ),
    ).then(() => {
      if (!cancelled) setReady(true);
    });
    return () => {
      cancelled = true;
      window.clearTimeout(fallback);
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const stopAudio = startCrowdAmbience(TOTAL_MS + OUT_MS);
    const timers: number[] = [];

    FRAMES.forEach((_, i) => {
      if (i === 0) return;
      timers.push(window.setTimeout(() => setIndex(i), i * FRAME_MS));
    });
    timers.push(window.setTimeout(() => setLeaving(true), TOTAL_MS));
    timers.push(window.setTimeout(onDone, TOTAL_MS + OUT_MS));

    return () => {
      timers.forEach(window.clearTimeout);
      stopAudio();
    };
  }, [onDone, ready]);


  return (
    <div
      aria-hidden
      className={`fixed inset-0 z-[100] overflow-hidden bg-black transition-opacity duration-500 ${
        leaving ? "opacity-0" : "opacity-100"
      }`}
    >
      {FRAMES.map((frame, i) => (
        <img
          key={frame.src}
          src={frame.src}
          alt=""
          className={`absolute inset-0 h-full w-full object-cover transition-all duration-200 ease-out ${
            i === index ? "scale-100 opacity-100 blur-0" : "scale-110 opacity-0 blur-sm"
          }`}
        />
      ))}

      {/* film flicker + vignette */}
      <div className="animate-film-flicker pointer-events-none absolute inset-0 bg-black/25" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_35%,rgba(0,0,0,0.85))]" />
      <div className="grain-overlay pointer-events-none absolute inset-0" />

      {/* shutter sweep on each cut */}
      <div
        key={index}
        className="animate-film-shutter pointer-events-none absolute inset-0 bg-black"
      />

      {/* letterbox bars */}
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 bg-black transition-all duration-500 ${
          leaving ? "h-1/2" : "h-[9%]"
        }`}
      />
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 bg-black transition-all duration-500 ${
          leaving ? "h-1/2" : "h-[9%]"
        }`}
      />

      <div className="absolute inset-x-0 bottom-[12%] flex flex-col items-center gap-3 px-6 text-center">
        <p className="font-logo text-[0.8rem] tracking-[0.4em] text-white">CRICKET</p>
        <p className="caps text-[0.6rem] tracking-[0.3em] text-white/70">
          {FRAMES[index]?.caption}
        </p>
        <div className="h-px w-40 overflow-hidden bg-white/20">
          <div
            className="h-full bg-white transition-all duration-300 ease-linear"
            style={{ width: `${((index + 1) / FRAMES.length) * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}
