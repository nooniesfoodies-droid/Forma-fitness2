/**
 * Estimate steps from walking time and pace.
 * Stride length grows with walking speed (about 0.43 x height at a slow stroll,
 * about 0.52 x height at a fast walk). With a 165 cm height this gives roughly
 * 75 steps/min at 3.2 km/h, 103 at 4.8 km/h and 125 at 6.4 km/h, in line with
 * published walking-cadence ranges.
 */
export interface StepEstimate {
  steps: number;
  distanceKm: number;
  strideM: number;
  cadence: number;
}

export function strideLengthM(heightCm: number, speedKmh: number): number {
  const h = Math.min(220, Math.max(120, heightCm || 170)) / 100;
  const v = Math.min(8, Math.max(2, speedKmh));
  return h * (0.34 + 0.0275 * v);
}

export function estimateSteps(minutes: number, speedKmh: number, heightCm: number): StepEstimate | null {
  if (!Number.isFinite(minutes) || !Number.isFinite(speedKmh) || minutes <= 0 || speedKmh <= 0) return null;
  const distanceKm = (speedKmh * minutes) / 60;
  const strideM = strideLengthM(heightCm, speedKmh);
  const steps = Math.round((distanceKm * 1000) / strideM);
  return {
    steps,
    distanceKm: Math.round(distanceKm * 100) / 100,
    strideM: Math.round(strideM * 100) / 100,
    cadence: Math.round(steps / minutes),
  };
}

/** Convert a pace in minutes per km to km/h. */
export function paceToSpeedKmh(minPerKm: number): number {
  return minPerKm > 0 ? 60 / minPerKm : 0;
}
