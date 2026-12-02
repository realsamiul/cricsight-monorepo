import type { RegistryEntry } from "./cricket-types";
import indexJson from "@/data/search-index.json";

/**
 * Real search index built from the archive (players, teams, venues).
 * Replaces the old mockRegistry, which only ever held a handful of rows.
 */

export type SearchRow = {
  canonical_id: string;
  name: string;
  entity: "player" | "team" | "venue";
  route_id: number;
  subtitle: string;
};

export const searchIndex: SearchRow[] = indexJson as SearchRow[];

/** Kept for the existing SearchDrawer contract. */
export type IndexedEntity = RegistryEntry;

export const toRegistryEntry = (r: SearchRow): RegistryEntry => ({
  canonical_id: r.canonical_id,
  name: r.name,
  ids: { sportmonks: r.route_id },
  collided: false,
  entity: r.entity,
});

/** Prefix matches rank above substring matches; exact beats both. */
export function searchEntities(query: string, limit = 24): SearchRow[] {
  const term = query.trim().toLowerCase();
  if (term.length < 2) return searchIndex.slice(0, limit);

  const exact: SearchRow[] = [];
  const prefix: SearchRow[] = [];
  const contains: SearchRow[] = [];

  for (const row of searchIndex) {
    const name = row.name.toLowerCase();
    if (name === term) exact.push(row);
    else if (name.startsWith(term)) prefix.push(row);
    else if (name.includes(term)) contains.push(row);
    if (exact.length + prefix.length + contains.length >= limit * 4) break;
  }

  return [...exact, ...prefix, ...contains].slice(0, limit);
}
