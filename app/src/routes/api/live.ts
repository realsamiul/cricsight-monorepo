import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";

/**
 * Live scores proxy.
 *
 * The Sportmonks token must never reach the browser, so every call happens
 * here. Responses are cached in module memory for 20s — comfortably inside the
 * provider's 2,000 calls/hour/endpoint budget even under a traffic spike, and
 * short enough that a score feels current during a match.
 *
 * GET /api/live            -> matches in progress
 * GET /api/live?fixture=ID -> one fixture with full scorecard
 */

const BASE = "https://cricket.sportmonks.com/api/v2.0";
const TTL_MS = 20_000;

type CacheEntry = { at: number; body: unknown };
const cache = new Map<string, CacheEntry>();

const token = () =>
  process.env["SPORTMONKS_TOKEN"] ??
  process.env["SPORTMONKS_API_KEY"] ??
  "";

async function fetchSm(path: string, params: Record<string, string>) {
  const qs = new URLSearchParams({ ...params, api_token: token() });
  const res = await fetch(`${BASE}/${path}?${qs}`, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error(`sportmonks ${res.status}`);
  }
  return res.json();
}

/** Reduce a Sportmonks fixture to only what the scoreboard needs. */
function shapeFixture(f: Record<string, unknown>) {
  const local = (f["localteam"] ?? {}) as Record<string, unknown>;
  const visitor = (f["visitorteam"] ?? {}) as Record<string, unknown>;
  const runs = (f["runs"] ?? []) as Record<string, unknown>[];
  const venue = (f["venue"] ?? {}) as Record<string, unknown>;

  return {
    id: f["id"],
    name: f["name"] ?? `${local["name"] ?? ""} v ${visitor["name"] ?? ""}`,
    type: f["type"],
    status: f["status"],
    note: f["note"],
    startingAt: f["starting_at"],
    live: f["live"] === true,
    venue: venue["name"] ? { name: venue["name"], city: venue["city"] ?? "" } : null,
    localTeam: {
      id: local["id"],
      name: local["name"],
      code: local["code"],
      image: local["image_path"],
    },
    visitorTeam: {
      id: visitor["id"],
      name: visitor["name"],
      code: visitor["code"],
      image: visitor["image_path"],
    },
    innings: runs.map((r) => ({
      teamId: r["team_id"],
      score: r["score"],
      wickets: r["wickets"],
      overs: r["overs"],
    })),
  };
}

export const Route = createFileRoute("/api/live")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!token()) {
          return Response.json(
            { error: "SPORTMONKS_TOKEN not configured" },
            { status: 500 },
          );
        }

        const url = new URL(request.url);
        const fixtureId = url.searchParams.get("fixture");
        const key = fixtureId ? `fixture:${fixtureId}` : "live";

        const hit = cache.get(key);
        if (hit && Date.now() - hit.at < TTL_MS) {
          return Response.json(hit.body, {
            headers: { "x-cache": "hit", "cache-control": "public, max-age=15" },
          });
        }

        try {
          let body: unknown;

          if (fixtureId) {
            const json = await fetchSm(`fixtures/${fixtureId}`, {
              include:
                "batting,bowling,lineup,venue,runs,scoreboards,tosswon,manofmatch,localteam,visitorteam,firstumpire,secondumpire",
            });
            body = { fixture: shapeFixture(json["data"] ?? {}), raw: json["data"] };
          } else {
            const json = await fetchSm("livescores", {
              include: "localteam,visitorteam,venue,runs",
            });
            body = { matches: ((json["data"] ?? []) as Record<string, unknown>[]).map(shapeFixture) };
          }

          cache.set(key, { at: Date.now(), body });
          return Response.json(body, {
            headers: { "x-cache": "miss", "cache-control": "public, max-age=15" },
          });
        } catch (err) {
          // Serve stale rather than an empty scoreboard during a provider blip.
          if (hit) {
            return Response.json(hit.body, { headers: { "x-cache": "stale" } });
          }
          return Response.json(
            { error: err instanceof Error ? err.message : "upstream failed" },
            { status: 502 },
          );
        }
      },
    },
  },
});
