import { createFileRoute } from "@tanstack/react-router";
import { Bookmark } from "lucide-react";
import { useBookmarks } from "@/hooks/useBookmarks";

const title = "Profile";
const description = "Your locally saved clips, stats and articles.";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: `${title} — Cricket Match Centre` },
      { name: "description", content: description },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { count } = useBookmarks();

  return (
    <main className="textured grain-overlay flex min-h-[100dvh] flex-col items-center justify-center gap-5 px-6 text-center">
      <div className="relative z-10 max-w-sm">
        <Bookmark className="mx-auto h-10 w-10 text-white/60" />
        <h1 className="font-display mt-4 text-3xl tracking-tight text-white">
          Saved items
        </h1>
        <p className="mt-3 text-sm text-white/60">
          Bookmarks live in this browser for now.{" "}
          You have <span className="font-bold text-white">{count}</span> saved
          {count === 1 ? " item" : " items"}. Accounts and sync come back in a later phase.
        </p>
      </div>
    </main>
  );
}
