/**
 * Cricket over arithmetic.
 *
 * The single most common bug in cricket software: an over count like "19.4"
 * is NOT nineteen point four overs. It means 19 completed overs plus 4 balls,
 * i.e. 19 + 4/6 = 19.667 overs. Dividing runs by 19.4 inflates the run rate
 * and economy — for a 20-over innings it is out by roughly 2%.
 *
 * Everything that divides by overs must go through these helpers.
 */

/** "19.4" -> total legal balls (118). Accepts a number or a string. */
export function ballsFromOvers(overs: number | string | null | undefined): number {
  if (overs == null) return 0;
  const value = typeof overs === "string" ? Number.parseFloat(overs) : overs;
  if (!Number.isFinite(value) || value <= 0) return 0;
  const whole = Math.floor(value);
  // Guard against float drift like 19.400000000000002 and stray .6+ inputs.
  const balls = Math.round((value - whole) * 10);
  return whole * 6 + Math.min(balls, 5);
}

/** Batting run rate: runs per over over the true decimal overs. */
export function runRate(runs: number, overs: number | string | null | undefined): number {
  const balls = ballsFromOvers(overs);
  if (balls <= 0) return 0;
  return (runs * 6) / balls;
}

/** Bowling economy: conceded runs per over. */
export function economy(runs: number, overs: number | string | null | undefined): number {
  return runRate(runs, overs);
}

/** Format for display: 2 decimal places, or an em dash when undefined. */
export function fmtRate(value: number): string {
  return Number.isFinite(value) && value > 0 ? value.toFixed(2) : "—";
}

/** Required run rate for a chase. */
export function requiredRate(runsNeeded: number, ballsRemaining: number): number {
  if (ballsRemaining <= 0) return 0;
  return (runsNeeded * 6) / ballsRemaining;
}
