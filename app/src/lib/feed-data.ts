import feedJson from "@/data/feed.json";

/**
 * The reel feed.
 *
 * Replaces the hand-written demo entries with real media:
 *   - cricket clips from Dailymotion (public search, no key)
 *   - stat cards computed from the Cricsheet archive we already hold
 *   - Unsplash photography for card backgrounds, credited per the licence
 *
 * Rebuild with `python3 work/build_media.py`.
 */

export type FeedKind = "media" | "article";

export type FeedItem = {
  id: string;
  kind: FeedKind;
  /** finer-grained type used for the badge */
  type: "clip" | "stat" | "tweet" | "article";
  title: string;
  body?: string;
  source: string;
  url: string;
  image?: string;
  handle?: string;
  stat?: { value: string; label: string };
  duration?: string;
  publishedAt: string;
  credit?: string;
  /** Direct HLS stream (Dailymotion), used for autoplay playback. */
  videoUrl?: string | null;
};

type FeedFile = { generatedAt: string; items: FeedItem[] };

const file = feedJson as unknown as FeedFile;

export const feedItems: FeedItem[] = file.items;
export const feedGeneratedAt = file.generatedAt;

export const feedFilters = [
  { id: "all", label: "All" },
  { id: "media", label: "Media" },
  { id: "stat", label: "Stats" },
] as const;

export type FeedFilterId = "all" | "clip" | "stat";
