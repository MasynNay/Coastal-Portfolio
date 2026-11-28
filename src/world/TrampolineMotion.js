// Choreography uses the existing fully drawn crouch, leap, tuck, extension
// and landing cells for every costume. Motion is anchored at the mat and the
// rotations happen about the rider's torso, not the ground or their feet.
export const mountTime = 1400;
export const bounceDuration = 1040;
export const flipDuration = 1220;
const clamp = (t) => Math.max(0, Math.min(1, t));
const ease = (t) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};

// Normalized time and authored pose index (0–14). Grounded
// anticipation and landing are part of the animation, not just a y-axis bob.
const ordinary = [
  [0, 0],
  [0.12, 3],
  [0.23, 5],
  [0.31, 6],
  [0.48, 7],
  [0.57, 8],
  [0.72, 9],
  [0.84, 11],
  [0.89, 12],
  [1, 14],
];
const acrobatic = [
  [0, 0],
  [0.12, 3],
  [0.21, 5],
  [0.31, 6],
  [0.43, 7],
  [0.57, 8],
  [0.7, 9],
  [0.81, 10],
  [0.87, 11],
  [0.93, 12],
  [1, 14],
];
function sample(keys, t) {
  t = clamp(t);
  const index = keys.findIndex((k) => k[0] >= t);
  if (index <= 0) return keys[0][1];
  const [start, fromFrame] = keys[index - 1],
    [end, toFrame] = keys[index];
  const u = (t - start) / (end - start);
  return Math.round(fromFrame + (toFrame - fromFrame) * u);
}
// A single ballistic arc per jump: unlike independent eased key elevations,
// this never hesitates mid-flight. The spring flexes only during ground contact.
function bouncePhysics(t, takeoff, landing, apex) {
  const flight = clamp((t - takeoff) / (landing - takeoff));
  const lift = 4 * apex * flight * (1 - flight);
  const contact =
    t < takeoff ? t / takeoff : t > landing ? (t - landing) / (1 - landing) : 0;
  return { lift, matCompression: Math.sin(Math.PI * contact) * 0.08 };
}
export function trampolineMotion(elapsed, trick) {
  if (trick && elapsed >= trick.at && elapsed < trick.at + flipDuration) {
    const t = (elapsed - trick.at) / flipDuration;
    const frame = sample(acrobatic, t),
      air = ease((t - 0.23) / 0.61);
    const flip = trick.kind === "frontflip" ? 1 : -1;
    return {
      frame,
      ...bouncePhysics(t, 0.21, 0.87, 1.55),
      rotation: flip * Math.PI * 2 * air,
      direction:
        t < 0.18
          ? Math.min(2, Math.floor(t / 0.06))
          : t > 0.9
            ? Math.max(0, Math.round((1 - t) * 20))
            : trick.kind === "full"
              ? (2 + Math.round(air * 8)) % 8
              : 2,
      kind: trick.kind,
    };
  }
  const start =
    trick && elapsed >= trick.at + flipDuration
      ? trick.at + flipDuration
      : mountTime;
  const t = (Math.max(0, elapsed - start) % bounceDuration) / bounceDuration;
  const frame = sample(ordinary, t);
  return {
    frame,
    ...bouncePhysics(t, 0.23, 0.89, 0.99),
    rotation: 0,
    direction: 0,
    kind: null,
  };
}
export function scheduleFlip(elapsed, previous, random = Math.random) {
  if (previous && elapsed < previous.at + flipDuration) return null;
  const start = previous ? previous.at + flipDuration : mountTime;
  const phase = Math.max(0, elapsed - start);
  const next =
    elapsed < start
      ? start
      : start + Math.ceil(phase / bounceDuration) * bounceDuration;
  return {
    at: next,
    kind: ["backflip", "frontflip", "full"][
      Math.min(2, Math.floor(random() * 3))
    ],
  };
}
// The shipped board-trick sheets have 15 active full-body poses. The same
// normalization also accepts future atlases with additional in-betweens.
export const trampolineFrameTime = (sheet, frame) =>
  Math.min(
    (sheet?.cycleFrames || 15) - 1,
    Math.round((frame * ((sheet?.cycleFrames || 15) - 1)) / 14),
  ) * (sheet?.frameMs || 47.5);
