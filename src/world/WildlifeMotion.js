// Contact points stay with the simulation. These secondary motions run between
// atlas poses and never move a catch target or a character's collision position.
const tau = 2 * Math.PI;
const bugStyles = {
  Spiders: "hop",
  Mantises: "sway",
  Butterflies: "flutter",
  Ladybugs: "scuttle",
  Dragonflies: "hover",
};

export const bugMotionStyle = (category) => bugStyles[category] || "hop";

function individualPhase(id = "") {
  let phase = 0;
  for (let i = 0; i < id.length; i++)
    phase = (phase * 31 + id.charCodeAt(i)) % 997;
  return phase / 997;
}

export function wildlifePose(actor, time) {
  const offset = individualPhase(actor.id);
  const age = Math.max(0, time - (actor.spawnedAt ?? 0));
  const phase = (period) => (age / period + offset) % 1;
  const wave = (period) => Math.sin(tau * phase(period));
  if (actor.kind === "duck" || actor.kind === "goose") {
    if (actor.inWater)
      return {
        lift: wave(1600) * 0.025,
        wake: actor.moving ? phase(1200) : null,
      };
    return { shadow: 0 };
  }
  if (actor.kind === "dog") {
    if (actor.sniffing) {
      const dip = (1 - Math.cos(tau * phase(1400))) / 2;
      const side = Math.sign(Math.sin((actor.direction * Math.PI) / 4));
      return { rotate: dip * side * 0.055, shadow: 0 };
    }
    return { shadow: 0 };
  }
  if (actor.kind === "pond") return null;
  if (actor.kind !== "land") return null;
  if (actor.lift > 0) return { shadow: actor.lift, animate: false };
  switch (bugMotionStyle(actor.category)) {
    case "flutter": {
      const lift = 0.32 + wave(1400) * 0.13;
      return {
        lift,
        offsetX: wave(2300) * 0.16,
        rotate: wave(1400) * 0.065,
        shadow: lift,
        animate: true,
      };
    }
    case "hover": {
      const lift = 0.28 + wave(1900) * 0.055;
      return {
        lift,
        offsetX: wave(3000) * 0.13,
        rotate: wave(1900) * 0.035,
        shadow: lift,
        animate: true,
      };
    }
    case "sway":
      return { animate: phase(3900) < 0.17, shadow: 0 };
    case "scuttle":
      return { animate: phase(3300) < 0.23, shadow: 0 };
    default: {
      const jump = phase(4300) / 0.105;
      const lift = jump < 1 ? 0.19 * 4 * jump * (1 - jump) : 0;
      return { lift, shadow: lift, animate: jump < 1 };
    }
  }
}

// Trails are drawn underneath a swimmer and fade before they reach another
// bird. The opening V follows the actual heading rather than the painted row.
export function drawWildlifeContact(ctx, p, unit, actor, motion) {
  if (motion.wake != null) {
    const angle = (actor.direction * Math.PI) / 4;
    ctx.save();
    ctx.translate(p.x, p.y - unit * 0.1);
    ctx.rotate(-angle);
    ctx.strokeStyle = "#e1fbf2";
    ctx.lineWidth = Math.max(1, unit * 0.027);
    ctx.lineCap = "round";
    for (let i = 0; i < 2; i++) {
      const t = (motion.wake + i / 2) % 1;
      const spread = unit * (0.16 + 0.24 * t);
      const rear = -unit * (0.23 + 0.59 * t);
      ctx.globalAlpha = 0.65 * Math.sin(Math.PI * t);
      ctx.beginPath();
      ctx.moveTo(-spread, rear - unit * 0.18);
      ctx.quadraticCurveTo(0, rear + unit * 0.08, spread, rear - unit * 0.18);
      ctx.stroke();
    }
    ctx.restore();
  } else if (motion.shadow != null) {
    const lift = motion.shadow;
    const size = (actor.h || 0.75) * unit;
    ctx.fillStyle = `rgba(27, 47, 40, ${0.29 / (1 + lift * 1.8)})`;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, size * (0.26 + lift * 0.09), size * 0.085, 0, 0, tau);
    ctx.fill();
  }
}
