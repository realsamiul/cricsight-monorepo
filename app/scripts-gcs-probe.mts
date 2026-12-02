// Test: ADC + GCS + Redis connectivity from this box
import { Storage } from "@google-cloud/storage";

const storage = new Storage({
  projectId: process.env.GOOGLE_CLOUD_PROJECT,
});
const bucket = storage.bucket("monarqlabs-gemini-workspace");

async function readJson<T>(path: string): Promise<T> {
  const [buf] = await bucket.file(path).download();
  return JSON.parse(buf.toString()) as T;
}

const player = await readJson<any>("cricket/raw/sportmonks/players/256.json");
console.log("player:", player._canonical_id, player.fullname);

const reg = await readJson<any>("cricket/meta/id_registry.json");
console.log("registry entities:", Object.keys(reg.entities ?? {}).length);

const t0 = Date.now();
const fx = await readJson<any>("cricket/raw/sportmonks/fixtures/1001.json");
console.log("fixture:", fx._canonical_id, "balls:", fx.balls?.length, "fetch ms:", Date.now() - t0);

// Redis smoke test
const { default: IORedis } = await import("ioredis");
const redis = new IORedis(process.env.REDIS_URL ?? "redis://localhost:6379");
await redis.set("cricket:smoke", JSON.stringify({ ok: Date.now() }), "EX", 60);
console.log("redis:", await redis.get("cricket:smoke"));
redis.disconnect();
