import { useCallback, useEffect, useState } from "react";
import type { FeedItem } from "@/lib/feed-data";

// Local-only bookmarks (Supabase stripped; reintroduce persistence
// when an auth provider is added back).
const STORAGE_KEY = "cricket-bookmarks-v1";

function readIds(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
}

export function useBookmarks() {
  const [ids, setIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    setIds(readIds());
  }, []);

  const toggle = useCallback((item: FeedItem) => {
    setIds((prev) => {
      const next = new Set(prev);
      if (next.has(item.id)) next.delete(item.id);
      else next.add(item.id);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
      } catch {
        // storage unavailable (private mode) — keep in-memory only
      }
      return next;
    });
  }, []);

  const isSaved = useCallback((id: string) => ids.has(id), [ids]);

  return { toggle, isSaved, count: ids.size };
}
