// One-time ETL: build cricket/meta/maps/rosters.json
// For each of the 12 Full-Member teams: union of the two most recent
// non-empty season squads, deduped by player id, resolved with canonical ids.
import { Storage } from "@google-cloud/storage";

const storage = new Storage({ projectId: process.env.GOOGLE_CLOUD_PROJECT });
const bucket = storage.bucket("monarqlabs-gemini-workspace");
const P = "cricket/";

const TEAMS = [1, 10, 36, 37, 38, 39, 40, 41, 42, 43, 46, 100];

async function readJson(path) {
  const [buf] = await bucket.file(P + path).download();
  return JSON.parse(buf.toString());
}

const codes = {};
for (const id of TEAMS) {
  const t = await readJson(`raw/sportmonks/teams/${id}.json`);
  codes[id] = { code: t.code, name: t.name, canonical_id: t._canonical_id, image_path: t.image_path };
}

// list squad files per team
const [files] = await bucket.getFiles({ prefix: P + "raw/sportmonks/squads/" });
const byTeam = {};
for (const f of files) {
  const m = f.name.match(/season_(\d+)_team_(\d+)\.json$/);
  if (!m) continue;
  const [, season, team] = m;
  if (!TEAMS.includes(Number(team))) continue;
  (byTeam[team] ??= []).push(Number(season));
}

// registry for canonical resolution
const regRaw = await readJson("meta/id_registry.json");
const smToCanonical = new Map(
  Object.values(regRaw.entities)
    .filter((e) => e.ids?.sportmonks != null)
    .map((e) => [String(e.ids.sportmonks), e.canonical_id]),
);

const rosters = { generated_at: new Date().toISOString(), teams: {} };

for (const teamId of TEAMS) {
  const seasons = (byTeam[teamId] ?? []).sort((a, b) => b - a);
  const playersMap = new Map();
  const usedSeasons = [];
  for (const sid of seasons) {
    try {
      const sq = await readJson(`raw/sportmonks/squads/season_${sid}_team_${teamId}.json`);
      const squad = sq?.squad ?? [];
      if (!squad.length) continue;
      usedSeasons.push(sid);
      for (const p of squad) {
        if (!playersMap.has(p.id)) {
          playersMap.set(p.id, {
            id: p.id,
            canonical_id: smToCanonical.get(String(p.id)) ?? null,
            fullname: p.fullname,
            firstname: p.firstname,
            lastname: p.lastname,
            battingstyle: p.battingstyle ?? null,
            bowlingstyle: p.bowlingstyle ?? null,
            position_name: p.position?.name ?? null,
            image_path: p.image_path ?? null,
          });
        }
      }
      if (usedSeasons.length >= 2) break;
    } catch {
      // missing file — skip
    }
  }
  rosters.teams[codes[teamId].code] = {
    team_sm_id: teamId,
    name: codes[teamId].name,
    canonical_id: codes[teamId].canonical_id,
    image_path: codes[teamId].image_path,
    seasons_used: usedSeasons,
    players: [...playersMap.values()].sort((a, b) => a.fullname.localeCompare(b.fullname)),
  };
  console.log(codes[teamId].code, "seasons", usedSeasons, "players", playersMap.size);
}

await bucket.file(P + "meta/maps/rosters.json").save(JSON.stringify(rosters));
console.log("uploaded meta/maps/rosters.json");
