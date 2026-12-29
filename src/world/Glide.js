import sheets from "./SpriteSheets.json";
import { movementDirection } from "./animation";

export const glideSheets = ["glide-launch", "ability-glide", "glide-land"];
export const glideTakeoffMs = 650,
  glideLandingMs = 3250,
  glideDurationMs = 3900;
const ease = (t) => t * t * (3 - 2 * t);

function circle(effect, progress) {
  const theta = ease(progress) * Math.PI * 2,
    radius = effect.radius;
  const angle = effect.circleAngle,
    turn = effect.turn;
  const forward = { x: Math.sin(angle), z: Math.cos(angle) };
  const right = { x: Math.cos(angle) * turn, z: -Math.sin(angle) * turn };
  return {
    x:
      effect.x +
      radius * (right.x * (1 - Math.cos(theta)) + forward.x * Math.sin(theta)),
    z:
      effect.z +
      radius * (right.z * (1 - Math.cos(theta)) + forward.z * Math.sin(theta)),
    direction: movementDirection(
      right.x * Math.sin(theta) + forward.x * Math.cos(theta),
      right.z * Math.sin(theta) + forward.z * Math.cos(theta),
    ),
  };
}

// Plan the entire circle before takeoff. The same collision predicate used by
// walking prevents gliding through the new fence, a room wall or a building.
export function planGlide(effect, canVisit) {
  for (const radius of [1.6, 1.2, 0.8, 0.45])
    for (const facing of [0, -1, 1, -2, 2, -3, 3, 4])
      for (const turn of [1, -1]) {
        const candidate = {
          ...effect,
          radius,
          turn,
          circleAngle: ((effect.direction + facing) * Math.PI) / 4,
        };
        if (
          Array.from({ length: 65 }, (_, i) => circle(candidate, i / 64)).every(
            canVisit,
          )
        )
          return candidate;
      }
  return null;
}

// All phases use the paused world clock. Endpoints are exact, not an accumulated
// velocity, so finishing or cancelling always restores the original position.
export function glideVisual(effect, time) {
  if (
    effect?.kind !== "glide" ||
    !Number.isFinite(effect.circleAngle) ||
    !(effect.radius > 0) ||
    time < effect.started ||
    time >= effect.started + effect.duration
  )
    return null;
  const age = time - effect.started;
  const direction = movementDirection(
    Math.sin(effect.circleAngle),
    Math.cos(effect.circleAngle),
  );
  if (age < glideTakeoffMs)
    return {
      phase: "takeoff",
      asset: "glide-launch",
      frame: Math.min(
        (sheets["glide-launch"]?.columns || 4) - 1,
        Math.floor(
          age / (glideTakeoffMs / (sheets["glide-launch"]?.columns || 4)),
        ),
      ),
      x: effect.x,
      z: effect.z,
      direction,
      lift: 0.95 * ease(Math.max(0, (age - 250) / (glideTakeoffMs - 250))),
    };
  if (age < glideLandingMs) {
    const t = (age - glideTakeoffMs) / (glideLandingMs - glideTakeoffMs);
    const turn = ease(t) * Math.PI * 2;
    // Banking follows the projected turn, with level wings at both handoffs.
    const speed = 4 * t * (1 - t);
    return {
      bank:
        effect.turn *
        0.14 *
        speed *
        Math.cos(effect.circleAngle + effect.turn * turn),
      speed,
      phase: "gliding",
      asset: "ability-glide",
      frame:
        Math.floor(
          (age - glideTakeoffMs) /
            (480 / (sheets["ability-glide"]?.columns || 4)),
        ) % (sheets["ability-glide"]?.columns || 4),
      ...circle(
        effect,
        (age - glideTakeoffMs) / (glideLandingMs - glideTakeoffMs),
      ),
      lift: 0.95 + Math.sin(turn * 2) * 0.065 * speed,
    };
  }
  const t = (age - glideLandingMs) / (glideDurationMs - glideLandingMs);
  return {
    phase: "landing",
    asset: "glide-land",
    frame: Math.min(
      (sheets["glide-land"]?.columns || 4) - 1,
      Math.floor(t * (sheets["glide-land"]?.columns || 4)),
    ),
    x: effect.x,
    z: effect.z,
    direction,
    lift: 0.95 * (1 - ease(Math.min(1, t * 1.5))),
  };
}
// Hold the launch point in the middle of a wide view. At close zoom, pan
// only as far as needed for the wingtips, headroom and ground shadow.
// Ease any temporary zoom correction back out while the rider touches down.
export function glideCamera(
  focus,
  unit,
  width,
  height,
  viewY,
  pose,
  bodyHeight,
) {
  if (!pose?.lift) return { focus, unit };
  const blend = ease(Math.min(1, pose.lift / 0.9));
  const wings = bodyHeight * 1.34,
    rise = bodyHeight * 1.92 + pose.lift;
  const fit = Math.min(
    unit,
    width / (2 * wings + 0.25),
    height / (rise + 0.65),
  );
  const scale = unit + (fit - unit) * blend;
  const limit = (n, lo, hi) =>
    lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, n));
  const safeX = Math.max(0, width / (2 * scale) - wings);
  const x = pose.x - limit(pose.x - focus.x, -safeX, safeX);
  const z =
    pose.z -
    limit(
      pose.z - focus.z,
      rise - (height * viewY) / scale,
      (height * (1 - viewY)) / scale - 0.5,
    );
  return {
    unit: scale,
    focus: {
      x: focus.x + (x - focus.x) * blend,
      z: focus.z + (z - focus.z) * blend,
    },
  };
}
// Two tapered slipstreams follow the last 350 ms of real orbit positions.
// Render behind the player, with no history to leak across pauses or travel.
export function drawSlipstream(ctx, at, unit, effect, now, pose) {
  if (!pose?.speed) return;
  ctx.save();
  ctx.strokeStyle = "#d7fff7";
  ctx.lineCap = "round";
  const points = [];
  for (let i = 0; i <= 12; i++) {
    const sample = glideVisual(effect, now - i * 29);
    if (sample?.phase !== "gliding") break;
    points.push({ ...at(sample.x, sample.z), lift: sample.lift });
  }
  for (const side of [-1, 1]) {
    let last = null;
    for (let i = 0; i < points.length; i++) {
      const p = points[i],
        u = i / 12;
      const x = p.x + unit * side * (0.52 + u * 0.35);
      const y =
        p.y - unit * (p.lift + 1.35 + side * 0.17 + Math.sin(u * 5) * 0.11);
      if (last) {
        ctx.lineWidth = Math.max(1, unit * 0.065 * (1 - u));
        ctx.globalAlpha = 0.65 * pose.speed * (1 - u);
        ctx.beginPath();
        ctx.moveTo(last.x, last.y);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      last = { x, y };
    }
  }
  ctx.restore();
}
