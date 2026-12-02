import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bookmark, BookmarkCheck, ExternalLink, Play, Sigma } from "lucide-react";
import type { FeedItem } from "@/lib/feed-data";

/**
 * A single reel card.
 *
 * Instagram behaviour, implemented deliberately:
 *   - the card fills the viewport and scroll-snaps
 *   - video autoplays muted (browsers block unmuted autoplay without a gesture)
 *   - only the card in view plays; everything else is paused, so we never run
 *     several decoders at once
 *   - a tap on the video toggles mute, which is the affordance people expect
 *
 * If an item has no video URL it falls back to the image treatment used for
 * stat cards.
 */

type Props = {
  item: FeedItem;
  saved: boolean;
  canSave: boolean;
  onToggleSave: (item: FeedItem) => void;
  /** True when this card is the one occupying the viewport. */
  active: boolean;
};

export function FeedCard({ item, saved, canSave, onToggleSave, active }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<{ destroy: () => void } | null>(null);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);

  // Dailymotion serves HLS (.m3u8), which Safari plays natively but Chrome and
  // Firefox do not. hls.js bridges that, and is imported lazily so the reels
  // route is the only thing that pays for it.
  useEffect(() => {
    const v = videoRef.current;
    const src = item.videoUrl;
    if (!v || !src) return;

    // A progressive MP4 needs nothing beyond the native element. Only reach
    // for hls.js when the source is actually a playlist.
    if (!src.includes(".m3u8")) {
      v.src = src;
      return;
    }

    let cancelled = false;

    const native =
      v.canPlayType("application/vnd.apple.mpegurl") !== "" ||
      v.canPlayType("application/x-mpegURL") !== "";

    if (native) {
      v.src = src;
      return;
    }

    void (async () => {
      try {
        const { default: Hls } = await import("hls.js/dist/hls.light.min.mjs");
        if (cancelled) return;
        if (!Hls.isSupported()) {
          v.src = src;
          return;
        }
        const hls = new Hls({
          // Small buffer: reels are short and we jump between them constantly.
          maxBufferLength: 10,
          enableWorker: true,
        });
        hls.loadSource(src);
        hls.attachMedia(v);
        hlsRef.current = hls;
      } catch {
        v.src = src;
      }
    })();

    return () => {
      cancelled = true;
      hlsRef.current?.destroy();
      hlsRef.current = null;
    };
  }, [item.videoUrl]);

  // Play only when this card is the focused one. Muting is what makes
  // autoplay permitted at all, so it is forced back on when the card
  // loses focus — coming back to an unmuted video is jarring.
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;

    if (active) {
      v.muted = muted;
      const p = v.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {
          // Autoplay refused (low-power mode, data saver). Show the poster and
          // a play affordance instead of a black rectangle.
          setPlaying(false);
        });
      }
    } else {
      v.pause();
      v.currentTime = 0;
    }
  }, [active, muted]);

  const toggleMute = useCallback(() => {
    setMuted((m) => !m);
  }, []);

  const isVideo = item.type === "clip" && Boolean(item.videoUrl);
  const isStat = item.type === "stat";

  return (
    <section className="relative flex h-full w-full snap-start snap-always items-stretch justify-center px-3 pb-28 pt-20 sm:px-4">
      <article className="textured grain-overlay relative flex w-full max-w-md flex-col overflow-hidden rounded-3xl border border-white/10 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)]">
        {/* ── media layer ─────────────────────────────────────────────── */}
        {isVideo ? (
          <video
            ref={videoRef}
            poster={item.image}
            muted={muted}
            loop
            playsInline
            preload={active ? "auto" : "none"}
            onClick={toggleMute}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            className="absolute inset-0 h-full w-full cursor-pointer object-cover"
          />
        ) : (
          item.image && (
            <img
              src={item.image}
              alt={item.title}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover opacity-45"
            />
          )
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/25" />

        {/* ── top bar ─────────────────────────────────────────────────── */}
        <div className="relative z-10 flex items-center gap-2 p-5">
          <span className="caps inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[0.6rem] font-bold text-white backdrop-blur-sm">
            {isStat ? <Sigma className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            {isStat ? "Stat" : "Clip"}
          </span>
          {item.duration && (
            <span className="caps rounded-full bg-black/40 px-2.5 py-1 text-[0.6rem] font-semibold tabular-nums text-white/80">
              {item.duration}
            </span>
          )}
          <span className="caps ml-auto truncate text-[0.6rem] text-white/60">
            {item.source}
          </span>
        </div>

        {/* ── mute affordance ─────────────────────────────────────────── */}
        {isVideo && playing && (
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? "Unmute clip" : "Mute clip"}
            className="caps absolute right-4 top-16 z-20 rounded-full bg-black/50 px-3 py-1.5 text-[0.55rem] font-bold text-white backdrop-blur-sm transition-opacity hover:bg-black/70"
          >
            {muted ? "Tap for sound" : "Sound on"}
          </button>
        )}

        {/* ── bottom content ──────────────────────────────────────────── */}
        <div className="relative z-10 mt-auto flex flex-col gap-3 p-5 pt-0">
          {item.stat && (
            <div>
              <p className="font-display text-5xl leading-none tracking-tight tabular-nums text-white">
                {item.stat.value}
              </p>
              <p className="caps mt-2 text-[0.65rem] text-white/70">{item.stat.label}</p>
            </div>
          )}

          <h2 className="text-xl font-semibold leading-snug text-white">{item.title}</h2>

          {item.body && (
            <p className="text-[0.82rem] leading-relaxed text-white/75">{item.body}</p>
          )}

          <div className="mt-1 flex items-center gap-2">
            <span className="caps truncate text-[0.6rem] text-white/55">
              {item.credit ?? item.source}
            </span>

            <div className="ml-auto flex items-center gap-2">
              {canSave && (
                <button
                  type="button"
                  onClick={() => onToggleSave(item)}
                  aria-label={saved ? "Remove bookmark" : "Save"}
                  className="rounded-full bg-white/15 p-2.5 text-white backdrop-blur-sm transition-colors hover:bg-white/25"
                >
                  {saved ? (
                    <BookmarkCheck className="h-4 w-4" />
                  ) : (
                    <Bookmark className="h-4 w-4" />
                  )}
                </button>
              )}

              {isStat ? (
                <Link
                  to={item.url as never}
                  className="caps inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-[0.6rem] font-bold text-black transition-opacity hover:opacity-85"
                >
                  Open
                </Link>
              ) : (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="caps inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-[0.6rem] font-bold text-black transition-opacity hover:opacity-85"
                >
                  Source <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        </div>
      </article>
    </section>
  );
}
