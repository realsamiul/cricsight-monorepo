import type { Player } from "@/lib/cricket-types";
import { players } from "@/lib/cricket-data";

/** Index list: every player in the archive, newest/most prolific first. */
export type PlayerListItem = {
  id: number;
  canonical_id: string | null;
  fullname: string;
  firstname: string;
  lastname: string;
  position_name: string;
  position: { name: string };
  dateofbirth: string | null;
  battingstyle: string | null;
  bowlingstyle: string | null;
  image_path: string | null;
  team?: string | null;
  career?: { team_id: number }[];
};

/** Resolve a route param: numeric id or canonical slug ("player:tamim-iqbal"). */
export function resolvePlayer(param: string): Player | null {
  if (/^\d+$/.test(param)) {
    return players.find((p) => p.id === Number(param)) ?? null;
  }
  const slug = param.includes(":") ? param.split(":")[1] : param;
  return (
    players.find((p) => p._canonical_id === `player:${slug}`) ??
    players.find((p) => p._canonical_id === param) ??
    null
  );
}

export function getPlayers(): PlayerListItem[] {
  return players.map((p) => ({
    id: p.id,
    canonical_id: p._canonical_id,
    fullname: p.fullname,
    firstname: p.firstname,
    lastname: p.lastname,
    position_name: p.position.name,
    position: p.position,
    dateofbirth: p.dateofbirth,
    battingstyle: p.battingstyle,
    bowlingstyle: p.bowlingstyle,
    image_path: p.image_path,
    team: (p as unknown as { team?: string | null }).team ?? null,
    career: p.career.map((c) => ({ team_id: c.team_id })),
  }));
}
