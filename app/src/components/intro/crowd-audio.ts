/**
 * Synthesised stadium ambience: filtered noise bed + swelling crowd roars.
 * Generated in-browser, so no external audio asset is required.
 */
export function startCrowdAmbience(durationMs: number) {
  if (typeof window === "undefined") return () => {};

  const Ctx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return () => {};

  let ctx: AudioContext;
  try {
    ctx = new Ctx();
  } catch {
    return () => {};
  }

  const now = ctx.currentTime;
  const seconds = durationMs / 1000;

  const frames = Math.floor(ctx.sampleRate * Math.max(2, seconds));
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < frames; i += 1) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2 + white * 0.35;
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;

  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 900;
  band.Q.value = 0.6;

  const roar = ctx.createGain();
  roar.gain.setValueAtTime(1, now);
  for (let t = 0.2; t < seconds; t += 0.65) {
    roar.gain.setValueAtTime(1, now + t);
    roar.gain.linearRampToValueAtTime(2.1, now + t + 0.12);
    roar.gain.linearRampToValueAtTime(1, now + t + 0.45);
  }

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.exponentialRampToValueAtTime(0.16, now + 0.4);
  master.gain.setValueAtTime(0.16, now + Math.max(0.5, seconds - 0.6));
  master.gain.exponentialRampToValueAtTime(0.0001, now + seconds);

  source.connect(band).connect(roar).connect(master).connect(ctx.destination);
  source.start();
  source.stop(now + seconds + 0.1);

  void ctx.resume().catch(() => {});
  const resume = () => void ctx.resume().catch(() => {});
  window.addEventListener("pointerdown", resume, { once: true });

  return () => {
    window.removeEventListener("pointerdown", resume);
    try {
      source.stop();
    } catch {
      /* already stopped */
    }
    void ctx.close().catch(() => {});
  };
}
