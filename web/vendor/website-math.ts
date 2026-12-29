// Generated pure numerical prefix, unchanged from motion-study.ts.
type Vec = [number, number, number];
export type Robot = { knots: number[]; coefficients: Vec[][] };
type Contact = { pair: [number, number]; time: number };
export type Scene = {
  id: string; duration: number; separation: number; robots: Robot[]; free?: Robot[];
  contacts: Contact[]; contactCount?: number; strands?: number[];
  plot: number[][]; freePlot?: number[][];
};
type Projected = { x: number; y: number; depth: number };
type MotionPalette = {
  robots: string[]; plot: string; panel: string; grid: string; muted: string; rule: string;
  free: string; danger: string; safe: string; chassis: string[]; shell: string[];
};
const TAU = Math.PI * 2;
const PLAYBACK_SPEED = 1.3;
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const smooth = (x: number) => { const t = clamp(x, 0, 1); return t*t*t*(t*(t*6-15)+10); };

// Evaluate the original piecewise cubics in their local time basis.
export function position(robot: Robot, time: number): Vec {
  const t = clamp(time, robot.knots[0], robot.knots[robot.knots.length - 1]);
  let lo = 0, hi = robot.coefficients.length - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (robot.knots[mid] <= t) lo = mid; else hi = mid - 1;
  }
  const h = t - robot.knots[lo], c = robot.coefficients[lo];
  return [0, 1, 2].map(d => ((c[3][d] * h + c[2][d]) * h + c[1][d]) * h + c[0][d]) as Vec;
}

export function closestPair(points: Vec[]) {
  let distance = Infinity, pair: [number, number] = [0, 1];
  for (let i = 0; i < points.length; i++) for (let j = 0; j < i; j++) {
    const d = Math.hypot(...points[i].map((v, k) => v - points[j][k]));
    if (d < distance) { distance = d; pair = [j, i]; }
  }
  return { distance, pair };
}

export type EncounterTiming = {
  duration: number; events: [number, number]; flightSeconds: number;
  pauseSeconds: number; passSeconds: number; totalSeconds: number;
};

export function encounterTiming(scene: Scene): EncounterTiming {
  // Refine the archived unconstrained distance minimum; the planned event uses
  // the solver's exact contact time. Never round either event to a video frame.
  const samples = scene.freePlot!;
  const minimum = samples.reduce((best, row, i) => row[1] < samples[best][1] ? i : best, 0);
  let left = samples[Math.max(0, minimum-1)][0], right = samples[Math.min(samples.length-1, minimum+1)][0];
  const distance = (t: number) => closestPair(scene.free!.map(r => position(r, t))).distance;
  for (let i = 0; i < 60; i++) {
    const a = left+(right-left)/3, b = right-(right-left)/3;
    if (distance(a) < distance(b)) right = b; else left = a;
  }
  const flightSeconds = 14 / (PLAYBACK_SPEED * 2), pauseSeconds = 1.5;
  const passSeconds = flightSeconds + pauseSeconds + .65;
  return { duration: scene.duration, events: [(left+right)/2, scene.contacts[0].time], flightSeconds,
    pauseSeconds, passSeconds, totalSeconds: passSeconds*2 };
}

// A deterministic two-pass timeline keeps scrubbing, pausing, and camera motion
// synchronized. Progress covers both flights, including the encounter holds.
export function encounterFrame(timing: EncounterTiming, progress: number) {
  const elapsed = clamp(progress, 0, 1)*timing.totalSeconds;
  const pass = elapsed < timing.passSeconds ? 0 : 1;
  return encounterPassFrame(timing, pass, (elapsed-pass*timing.passSeconds)/timing.passSeconds);
}

// Each carousel step has its own timeline, including its exact overhead hold.
// Scrubbing to the end must stay on that pass, rather than select the next one.
export function encounterPassFrame(timing: EncounterTiming, pass: number, progress: number) {
  const local = clamp(progress, 0, 1)*timing.passSeconds;
  const event = timing.events[pass], arrival = event/timing.duration*timing.flightSeconds;
  const flightElapsed = local <= arrival ? local : local <= arrival+timing.pauseSeconds ? arrival : local-timing.pauseSeconds;
  const time = clamp(flightElapsed/timing.flightSeconds, 0, 1)*timing.duration;
  const camera = smooth(1-Math.abs(time-event)/(timing.duration*.19));
  const emphasis = smooth((local-arrival+.3)/.3) * (1-smooth((local-arrival-timing.pauseSeconds)/.4));
  const opacity = smooth(local/.35) * (pass === 0 ? 1-smooth((local-timing.passSeconds+.35)/.35) : 1);
  return { pass, mode: pass === 0 ? 'free' as const : 'planned' as const, time, camera, emphasis, opacity };
}

