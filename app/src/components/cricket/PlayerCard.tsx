import { Link } from "@tanstack/react-router";
import { PlayerAvatar } from "@/components/scorecard/PlayerAvatar";
import type { Player } from "@/lib/cricket-types";
import { ageFrom, battingHand, flagFor, groupName, teamForPlayer } from "@/lib/cricket-data";

type PlayerLike = {
  id: number;
  fullname: string;
  firstname: string;
  lastname: string;
  position: { name: string };
  dateofbirth: string | null;
  battingstyle: string | null;
  bowlingstyle: string | null;
  image_path: string | null;
  team?: string | null;
};

export function PlayerCard({ player }: { player: PlayerLike }) {
  return (
    <Link
      to="/players/$playerId"
      params={{ playerId: String(player.id) }}
      className="group flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-transform duration-200 hover:-translate-y-0.5"
    >
      <PlayerAvatar name={player.fullname} src={player.image_path ?? undefined} className="h-12 w-12" />
      <div className="min-w-0">
        <p className="caps truncate text-sm font-semibold text-card-foreground">
          {player.firstname} {player.lastname}
        </p>
        <p className="mt-0.5 text-[0.7rem] text-muted-foreground">
          {groupName(player.position.name)}{ageFrom(player.dateofbirth) ? ` · ${ageFrom(player.dateofbirth)} yrs` : ""}
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <BattingPill style={battingHand(player.battingstyle)} />
          {player.bowlingstyle && (
            <span className="caps rounded-md bg-secondary px-2 py-0.5 text-[0.55rem] font-semibold text-secondary-foreground">
              {player.bowlingstyle}
            </span>
          )}
        </div>
      </div>
      <span aria-hidden className="ml-auto text-lg">
        {flagFor(teamForPlayer(player)?.code ?? "")}
      </span>
    </Link>
  );
}

export function BattingPill({ style }: { style: "RHB" | "LHB" }) {
  return (
    <span
      className={`caps rounded-md px-2 py-0.5 text-[0.55rem] font-bold ${
        style === "RHB" ? "bg-navy text-navy-foreground" : "bg-crimson text-crimson-foreground"
      }`}
    >
      {style}
    </span>
  );
}
