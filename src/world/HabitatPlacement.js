import { residentLayout } from "./CollectionCounts";
import { aquariumSurfaces, habitatSurfaces } from "./HabitatSurfaces";

const stationary = /anemone|sand dollar|clam|oyster/i;
const bottomWater =
  /corydoras|loach|pleco|flounder|goby|ray|wobbegong|catshark|bamboo shark/i;
const surfaceWalkers = /sea pig|sea slug|sea cucumber/i;
const aquaticMotion = (species) => {
  const { name, category } = species;
  if (stationary.test(name) || /garden eel/i.test(name)) return "attached";
  if (/jellyfish/i.test(name)) return "drift";
  if (/seahorse|sea dragon/i.test(name)) return "hover";
  if (/urchin|sea star|starfish/i.test(name)) return "graze";
  if (category === "Turtles") return "paddle";
  if (
    category === "Shellfish" ||
    category === "Amphibians" ||
    surfaceWalkers.test(name)
  )
    return "bottom";
  if (bottomWater.test(name)) return "low-swim";
  return "swim";
};
const bugMotion = {
  Spiders: "hop",
  Mantises: "stalk",
  Butterflies: "flutter",
  Ladybugs: "crawl",
  Dragonflies: "dart",
};
const surfaceMotion = new Set([
  "attached",
  "bottom",
  "graze",
  "hop",
  "stalk",
  "crawl",
  "flutter",
  "dart",
]);
const fly = new Set(["flutter", "dart"]);
const relativeSize = { attached: 0.76, graze: 0.7, bottom: 0.82, paddle: 0.87 };
const surfacePace = {
  // Travel and leg cadence are separate so a mantis can take deliberate steps.
  hop: { speed: 12, cycles: 1.45 },
  stalk: { speed: 5, cycles: 0.95 },
  crawl: { speed: 8, cycles: 1.65 },
  bottom: { speed: 7, cycles: 1.2 },
  graze: { speed: 1.6, cycles: 0.36 },
};
const tau = 2 * Math.PI;
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);

// Advance along the painting at a constant pace, with an attached hold before
// turns. Hops depart from and land on the same route the spider can walk.
function surfaceRoute(points, motion, crowded, index) {
  const steps = [];
  const { speed, cycles } = surfacePace[motion];
  const path = [...points, ...points.slice(0, -1).reverse()];
  let duration = 0;
  let stride = 0;
  function add(from, to, kind, seconds) {
    steps.push({ from, to, kind, start: duration, seconds, stride });
    duration += seconds;
    stride = kind === "walk" ? stride + seconds * cycles : 0;
  }
  path.slice(1).forEach((to, i) => {
    const from = path[i];
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const end = i === 0 || i === points.length - 1;
    const hopping =
      motion === "hop" &&
      i % 3 !== 1 &&
      length < 23 &&
      Math.abs(to[1] - from[1]) < 9 &&
      Math.min(from[1], to[1]) >= 26;
    const wait = end
      ? 1.35 + index * 0.18
      : motion === "stalk" && i % 2 === 1
        ? 0.9
        : 0;
    if (wait || hopping) add(from, from, "rest", wait + (hopping ? 0.44 : 0));
    if (hopping) {
      add(from, to, "hop", length / 29 + 0.14);
    } else {
      add(from, to, "walk", length / speed);
    }
  });
  return { steps, duration, offset: crowded ? index * 2.55 : 0.5 };
}

function flightRoute(lines, motion, index) {
  const perches = lines.map((line, i) => line[(index + i) % line.length]);
  const steps = [];
  let duration = 0;
  perches.forEach((from, i) => {
    const to = perches[(i + 1) % perches.length];
    const rest = (motion === "dart" ? 2.0 : 1.55) + (i % 2) * 0.62;
    const seconds = Math.max(
      0.85,
      Math.hypot(to[0] - from[0], to[1] - from[1]) /
        (motion === "dart" ? 33 : 19),
    );
    steps.push({
      from,
      to: from,
      kind: "rest",
      start: duration,
      seconds: rest,
    });
    duration += rest;
    steps.push({ from, to, kind: "flight", start: duration, seconds });
    duration += seconds;
  });
  return { steps, duration, offset: index * 3.8 + 0.35 };
}

export function habitatPlacement(species, quantity, home, aquatic = false) {
  const motion = aquatic
    ? aquaticMotion(species)
    : bugMotion[species.category] || "hop";
  const surfaces = aquatic
    ? aquariumSurfaces
    : habitatSurfaces[home] || habitatSurfaces.terrarium;
  const group = residentLayout(quantity);
  return group.map((resident, index) => {
    // Different tracks and an offset on reused tracks spread larger groups out.
    const trackOffset =
      motion === "attached" && /anemone/i.test(species.name) ? 2 : 0;
    const track = surfaces[(index + trackOffset) % surfaces.length];
    const route = fly.has(motion)
      ? flightRoute(surfaces, motion, index)
      : surfaceMotion.has(motion) && motion !== "attached"
        ? surfaceRoute(track, motion, group.length > 1, index)
        : null;
    const [left, top] = track[1 + Math.floor(index / surfaces.length)];
    return {
      ...resident,
      scale: resident.scale * (relativeSize[motion] || 1),
      left,
      top,
      motion,
      route,
      index,
      count: group.length,
      placement: surfaceMotion.has(motion) ? "surface" : "water",
    };
  });
}

function sampleSurface(resident, elapsed) {
  const { route, motion } = resident;
  if (!route)
    return { left: resident.left, top: resident.top, stride: elapsed * 0.38 };
  const phase = (elapsed + route.offset) % route.duration;
  const index = route.steps.findIndex(
    ({ start, seconds }) => phase < start + seconds,
  );
  const { from, to, kind, start, seconds, stride } = route.steps[index];
  const following = route.steps[(index + 1) % route.steps.length];
  const previous = route.steps.at(index - 1);
  const t = (phase - start) / seconds;
  const progress = kind === "flight" || kind === "hop" ? ease(t) : t;
  // Keep the feet in contact through bends. A ramp takes its tangent
  // from the adjoining segments instead of rocking flat at each waypoint.
  const tangent = (step) =>
    Math.atan2(
      step.to[1] - step.from[1],
      Math.abs(step.to[0] - step.from[0]) * 1.65,
    );
  const segment = route.steps[index];
  const slope = tangent(segment);
  const entry = previous.kind === "walk" ? (slope + tangent(previous)) / 2 : 0;
  const exit = following.kind === "walk" ? (slope + tangent(following)) / 2 : 0;
  const grounded = mix(from[1], to[1], progress);
  const arc = 4 * t * (1 - t);
  const lift =
    kind === "flight"
      ? (motion === "dart" ? 9 : 14) * arc
      : kind === "hop"
        ? 5.5 * arc
        : 0;
  const dx =
    kind === "rest"
      ? t < 0.72
        ? previous.to[0] - previous.from[0]
        : following.to[0] - following.from[0]
      : to[0] - from[0];

  const cycles =
    motion === "dart"
      ? 3.2
      : motion === "flutter"
        ? 2.8
        : surfacePace[motion].cycles;
  const liftAboveSurface = Math.min(lift, Math.max(0, grounded - 21));
  return {
    left: mix(from[0], to[0], progress),
    top: grounded - liftAboveSurface,
    ground: grounded,
    facing: Math.sign(dx) || 1,
    tilt: kind === "flight" ? 11 * (2 * t - 1) * arc * Math.sign(dx) : 0,
    stride:
      kind === "rest"
        ? 0
        : kind === "hop"
          ? Math.min(0.99, t)
          : (stride || 0) + t * seconds * cycles,
    air: kind === "flight",
    lift: liftAboveSurface,
    slope:
      kind === "walk"
        ? mix(
            mix(entry, slope, ease(Math.min(1, t * 4))),
            exit,
            ease(Math.max(0, 4 * t - 3)),
          )
        : 0,
  };
}

function sampleWater(resident, elapsed) {
  const { motion, index, count } = resident;
  const spread = count === 1 ? 0 : ((index % 3) - 1) * 9;
  const setup = {
    swim: [15, 50, 12, 32],
    "low-swim": [18, 67, 5, 30],
    paddle: [19, 45, 18, 29],
    drift: [21, 45, 24, 12],
    hover: [23, 53, 16, 20],
  }[motion];
  const [period, depth, rise, width] = setup;
  const phase =
    tau *
    (elapsed / (period + index * 0.62) + (count === 1 ? 0.16 : index / count));
  const velocity = Math.cos(phase);
  const upright = motion === "drift" || motion === "hover";
  const lane = motion === "drift" && count > 1 ? spread * 1.8 : 0;
  const tuck = motion === "low-swim" ? spread * 0.44 : spread;
  return {
    left: 50 + Math.sin(phase) * width + lane,
    top: depth + tuck + Math.cos(phase) * rise,
    facing: Math.sign(velocity) || 1,
    turn: upright ? 0 : Math.max(0, 1 - Math.abs(velocity) / 0.23),
    profile: upright ? 1 : 0.4 + 0.6 * Math.abs(velocity) ** 0.55,
    tilt: upright ? 0 : -Math.sin(2 * phase) * 7,
    stride:
      elapsed * (motion === "paddle" ? 1 : motion === "drift" ? 0.7 : 1.25) +
      // A brief glide follows each set of tail strokes. The image keeps
      // moving forward while the tail slows into a turn.
      (upright ? 0 : (1 + Math.sin(2 * phase)) * 0.55) +
      index * 0.19,
  };
}

export function sampleHabitatMotion(resident, elapsed) {
  return resident.placement === "water"
    ? sampleWater(resident, elapsed)
    : sampleSurface(resident, elapsed);
}
