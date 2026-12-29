import { walkCycleMs } from "./Gait";
import { characterAsset } from "./Wardrobe";
import { trampolineFrameTime } from "./TrampolineMotion";

// The fifteen poses in each outfit's trick strip progress from standing
// through a crouch, extension, tuck and recovery. Land before turning back.
export const moves = {
  hop: { label: "Double hop", duration: 1360 },
  spin: { label: "Jump spin", duration: 1120 },
  flip: { label: "Side flip", duration: 1320 },
};
export function beginMove(name, character, outfit, direction, started) {
  if (!Object.hasOwn(moves, name)) return null;
  return {
    kind: "move",
    move: name,
    direction,
    started,
    duration: moves[name].duration,
    asset: characterAsset(character, outfit) + "-board-trick",
  };
}
const clamp = (t) => Math.min(1, Math.max(0, t));
const smooth = (t) => t * t * (3 - 2 * t);
export function movePose(effect, now, sheet, reduced = false) {
  if (
    effect?.kind !== "move" ||
    now < effect.started ||
    now >= effect.started + effect.duration
  )
    return null;
  const elapsed = now - effect.started;
  const double = effect.move === "hop",
    second = double && elapsed >= 620;
  const t = double
    ? second
      ? (elapsed - 620) / 740
      : elapsed / 620
    : elapsed / effect.duration;
  const flight = clamp((t - 0.215) / 0.62);
  const progress = smooth(flight);
  const height = double
    ? second
      ? 0.76
      : 0.48
    : effect.move === "spin"
      ? 1.08
      : 1.42;
  const lift = 4 * flight * (1 - flight) * height * (reduced ? 0.45 : 1);
  // Hold the tuck through the apex. The flip rotates around the torso
  // rather than swinging the feet about the ground.
  const frame = Math.round(
    t < 0.215
      ? (5 * t) / 0.215
      : t > 0.835
        ? 11 + (3 * (t - 0.835)) / 0.165
        : 5 + 6 * flight,
  );
  const sign = effect.direction > 4 ? -1 : 1;
  const spin = effect.move === "spin" && !reduced;
  const rotation =
    effect.move === "flip" && !reduced ? sign * 2 * Math.PI * progress : 0;
  return {
    direction:
      (effect.direction + (spin ? sign * Math.round(8 * progress) : 0) + 8) % 8,
    time: trampolineFrameTime(sheet, frame),
    lift,
    rotation,
    impact: reduced ? 0 : clamp((t - 0.835) / 0.165),
  };
}

// A ring of dust separates from the point of contact and dissipates.
// This is sampled from time, so skipped frames never accumulate particles.
export function drawContact(ctx, p, unit, height, lift, impact) {
  ctx.save();
  const radius = unit * height;
  ctx.fillStyle = "#163739";
  ctx.globalAlpha = 0.36 / (1 + lift);
  ctx.beginPath();
  ctx.ellipse(
    p.x,
    p.y,
    radius * (0.22 + lift * 0.05),
    radius * 0.065,
    0,
    0,
    2 * Math.PI,
  );
  ctx.fill();
  if (impact > 0 && impact < 1) {
    ctx.globalAlpha = 0.72 * (1 - impact);
    ctx.fillStyle = "#ffeac1";
    for (let i = 0; i < 10; i++) {
      const angle = (Math.PI * i) / 5;
      const reach = radius * (0.12 + impact * (i % 2 ? 0.42 : 0.31));
      const x = Math.cos(angle) * reach,
        y = Math.sin(angle) * reach * 0.24;
      const size = Math.max(1, radius * 0.044 * (1 - impact));
      ctx.fillRect(
        p.x + x,
        p.y + y - Math.sin(Math.PI * impact) * size,
        size * 1.7,
        size,
      );
    }
  }
  ctx.restore();
}
// Contact timing comes from distance traveled. Sample the last push-off
// analytically, so no particles trail into the next room or survive a stop.
export function drawStride(ctx, point, unit, actor, sand) {
  const step = (actor.time * 2) / walkCycleMs;
  const t = (step % 1) / 0.54;
  if (!(t > 0 && t < 1)) return;
  const heading = (actor.direction * Math.PI) / 4;
  const dx = Math.sin(heading),
    dz = Math.cos(heading);
  const foot = Math.floor(step) % 2 === 0 ? 1 : -1;
  ctx.save();
  ctx.globalAlpha = (1 - t) * 0.6;
  ctx.fillStyle = sand ? "#ffe3a5" : "#cfe1c7";
  for (let i = 0; i < 4; i++) {
    const behind = unit * (0.14 + t * (0.65 + 0.12 * i));
    const side = unit * (foot * 0.14 + (i - 1.5) * 0.14 * t);
    const lift = unit * (0.05 + 0.044 * i) * 4 * t * (1 - t);
    const size = Math.max(1, Math.round(unit * 0.055 * (1 - t * 0.7)));
    ctx.fillRect(
      Math.round(point.x - behind * dx + side * dz),
      Math.round(point.y - behind * dz - side * dx - lift),
      size,
      size,
    );
  }
  ctx.restore();
}
