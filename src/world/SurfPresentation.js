import { activityAsset } from "./Wardrobe";
import { movementDirection } from "./animation";

// Use one clean broadside drawing of the painted deck. Its rectangle includes
// the leash and rail, so changing direction doesn't swap the board's shape.
const deckCell = { x: 25, y: 3 * 192 + 140, width: 141, height: 47 };

export function surfPresentation(ride) {
  const baseDirection = ride.direction ?? 0;
  const heading =
    ride.visualHeading ?? ride.heading ?? (baseDirection * Math.PI) / 4;
  const edge = Math.sin(heading);
  const depth = Math.cos(heading) * 0.72;
  const step = ride.phase === "stepping" ? ride.transition : 0;
  const trick = ride.trickProgress ?? null;
  const balance = Math.min(1, Math.abs(ride.turn ?? 0));
  return {
    deckAngle: Math.atan2(depth, edge),
    deckLength: 2.7 * Math.hypot(edge, depth),
    deckLift: (ride.lift || 0) + 0.12,
    direction:
      step > 0.45 ? baseDirection : movementDirection(edge, Math.cos(heading)),
    step,
    // Ready stance, a rail-weight shift, or a single takeoff/recovery.
    balance,
    trick,
  };
}

export function surfBody(id, outfit, ride, pose, sheets) {
  const standingUp = ride.phase === "launching";
  const action =
    pose.step > 0.45
      ? "walk"
      : standingUp || pose.trick != null
        ? "board-trick"
        : "board-ride";
  const asset = activityAsset(id, outfit, action, sheets);
  const sheet = sheets[asset];
  if (!sheet || action === "walk")
    return { asset, time: ride.time, moving: true };
  const cycle = sheet.cycleFrames || sheet.columns;
  const phase = standingUp
    ? 0.58 + (ride.transition || 0) * 0.4
    : (pose.trick ?? (pose.balance > 0.15 ? 0.23 + pose.balance * 0.25 : 0));
  return {
    asset,
    time: Math.min(cycle - 1, Math.round(phase * (cycle - 1))) * sheet.frameMs,
    moving: phase > 0,
  };
}

export function drawSurfDeck(ctx, image, point, unit, pose) {
  if (!image) return;
  ctx.save();
  ctx.translate(point.x, point.y - pose.deckLift * unit);
  ctx.rotate(pose.deckAngle);
  ctx.imageSmoothingEnabled = false;
  const length = pose.deckLength * unit;
  const breadth = 0.83 * unit;
  ctx.drawImage(
    image,
    deckCell.x,
    deckCell.y,
    deckCell.width,
    deckCell.height,
    -length / 2,
    -breadth / 2,
    length,
    breadth,
  );
  ctx.restore();
}

// Foam stays at the point where the rail cut the water. Old sections spread
// and fade independently, so a turn leaves a curved line behind the board.
export function drawSurfTrail(ctx, at, unit, ride) {
  const points = ride.trail;
  if (!points?.length) return;
  ctx.save();
  ctx.lineCap = "round";
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i];
    if (b.time - a.time > 135) continue;
    const age = (ride.time - b.time) / 760;
    const fade = (1 - age) ** 2;
    const from = at(a.x, a.z),
      to = at(b.x, b.z);
    ctx.strokeStyle = "#b7e8e5";
    ctx.lineWidth = unit * (0.075 + age * 0.075);
    ctx.globalAlpha = fade * 0.58;
    for (const side of [-1, 1]) {
      const spread = side * unit * (0.19 + age * 0.38);
      ctx.beginPath();
      ctx.moveTo(
        from.x + Math.cos(a.heading) * spread,
        from.y - Math.sin(a.heading) * spread,
      );
      ctx.lineTo(
        to.x + Math.cos(b.heading) * spread,
        to.y - Math.sin(b.heading) * spread,
      );
      ctx.stroke();
    }
  }
  ctx.restore();
}

// The board rides the front shoulder of a small swell. A dark water face
// below the crest and a broken pale rim give it depth without a looping decal.
export function drawSurfShoulder(ctx, point, unit, ride, pose) {
  if (!ride.moving || ride.phase !== "riding" || pose.trick != null) return;
  const ripple = Math.sin(ride.time / 180) * 0.08;
  ctx.save();
  ctx.translate(point.x, point.y);
  ctx.rotate(pose.deckAngle);
  ctx.scale(unit, unit);
  const tail = -pose.deckLength * 0.4;
  const edge = 0.37 + ripple + (ride.turn || 0) * 0.14;
  ctx.fillStyle = "rgba(9, 99, 140, 0.26)";
  ctx.beginPath();
  ctx.moveTo(tail - 0.74, edge + 0.27);
  ctx.quadraticCurveTo(tail - 0.12, edge - 0.32, tail + 0.78, edge - 0.06);
  ctx.quadraticCurveTo(tail + 0.2, edge + 0.05, tail - 0.22, edge + 0.34);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(217, 248, 238, 0.75)";
  ctx.lineWidth = 0.065;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(tail - 0.68, edge + 0.2);
  ctx.quadraticCurveTo(tail - 0.36, edge - 0.04, tail - 0.05, edge - 0.08);
  ctx.moveTo(tail + 0.1, edge - 0.12);
  ctx.quadraticCurveTo(tail + 0.36, edge - 0.18, tail + 0.63, edge - 0.1);
  ctx.stroke();
  ctx.restore();
}
