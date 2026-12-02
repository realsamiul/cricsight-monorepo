import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { fixtures, players } from "@/lib/cricket-data";
import { mockVenues as venues } from "@/lib/gcs-data";

const BASE_URL = "https://architect-ai-ui.lovable.app";

interface SitemapEntry {
  path: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const entries: SitemapEntry[] = [
          { path: "/", changefreq: "daily", priority: "1.0" },
          { path: "/reels", changefreq: "daily", priority: "0.9" },
          { path: "/matches", changefreq: "daily", priority: "0.9" },
          { path: "/scorecard", changefreq: "daily", priority: "0.8" },
          { path: "/players", changefreq: "weekly", priority: "0.8" },
          { path: "/teams", changefreq: "weekly", priority: "0.8" },
          { path: "/venues", changefreq: "weekly", priority: "0.7" },
          { path: "/officials", changefreq: "monthly", priority: "0.6" },
          { path: "/rankings", changefreq: "weekly", priority: "0.7" },
          { path: "/standings", changefreq: "weekly", priority: "0.7" },
          ...fixtures.map((f) => ({
            path: `/matches/${f.id}`,
            changefreq: "daily" as const,
            priority: "0.7",
          })),
          ...players.map((p) => ({
            path: `/players/${p.id}`,
            changefreq: "weekly" as const,
            priority: "0.6",
          })),
          ...venues.map((v) => ({
            path: `/venues/${v.id}`,
            changefreq: "monthly" as const,
            priority: "0.5",
          })),
        ];

        const urls = entries.map((e) =>
          [
            `  <url>`,
            `    <loc>${BASE_URL}${e.path}</loc>`,
            e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
            e.priority ? `    <priority>${e.priority}</priority>` : null,
            `  </url>`,
          ]
            .filter(Boolean)
            .join("\n"),
        );

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
          ...urls,
          `</urlset>`,
        ].join("\n");

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
