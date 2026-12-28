import timing from "./Gait.json";
import contacts from "./GaitContacts.json";
import { walkSpeed, runSpeed } from "./Movement";
import { spriteFrame } from "./animation";

const settleMs = 115;
const bodyOf = (asset) => asset.replace(/-run$/, "");

// The engine stores stride phase in walking-clock milliseconds. A faster
// movement speed gives a longer running stride instead of multiplying an
// already separate running animation's playback speed a second time.
export const { walkCycleMs, runCycleMs } = timing;

// Contact detection can switch from a bent leg to the extended leg in one
// drawing. Easing the vertical origin over the stride prevents a whole-body
// jump. Work in a circular row, without sampling the extra idle column or a
// neighboring direction. Keep all authored poses and their original timing.
export function settledBaselines(sheet, baselines) {
  const n = sheet.cycleFrames;
  if (!sheet.rootAligned || !n || n < 4 || !baselines) return baselines;
  const output = baselines.slice();
  const limit = sheet.bodyHeight * 0.022;
  for (let row = 0; row < sheet.rows; row++) {
    const offset = row * sheet.columns;
    const source = baselines.slice(offset, offset + n);
    const abrupt = (values) =>
      values.some((y, i) => Math.abs(y - values[(i + 1) % n]) > limit);
    if (!abrupt(source)) continue;
    // Use the shortest triangular window that suppresses this row's spikes.
    for (let radius = 1; radius <= Math.ceil(n / 6); radius++) {
      const smooth = source.map((_, i) => {
        let sum = 0;
        for (let k = -radius; k <= radius; k++)
          sum += source[(i + n + k) % n] * (radius + 1 - Math.abs(k));
        return Math.round((100 * sum) / (radius + 1) ** 2) / 100;
      });
      if (!abrupt(smooth) || radius === Math.ceil(n / 6)) {
        for (let i = 0; i < n; i++) output[offset + i] = smooth[i];
        break;
      }
    }
  }
  return output;
}

export function advanceGait(distance, running = false) {
  const speed = running ? runSpeed : walkSpeed;
  const cycle = running ? runCycleMs : walkCycleMs;
  return (Math.max(0, distance) / speed) * 1000 * (walkCycleMs / cycle);
}

// Convert the shared phase only after the renderer resolves the actual sheet,
// including its same-costume loading fallback. Switching walk/run keeps the
// same leading foot. Fishing, surfing, abilities and vehicle clocks stay intact.
export function gaitTimeForSheet(sheet, time) {
  if (!sheet || !["walk", "run"].includes(sheet.action)) return time;
  const duration = (sheet.cycleFrames || sheet.columns || 4) * sheet.frameMs;
  return (time / walkCycleMs) * duration;
}

export function runningContactLift(sheet, moving, time, height) {
  if (!moving || sheet?.action !== "run" || sheet.footfallProfile) return 0;
  // There is a brief flight after each push-off. Keep most of the stride
  // grounded and lift the whole drawing by at most a few screen pixels.
  const halfStride = ((time * 2) / walkCycleMs) % 1;
  const flight = Math.max(0, Math.min(1, (halfStride - 0.54) / 0.34));
  return Math.sin(flight * Math.PI) * height * 0.045;
}

function closingStep(stride, sheet) {
  const profile = contacts[stride.art];
  if (!profile || profile.revision !== sheet.revision) return walkCycleMs / 10;
  const cycle = sheet.cycleFrames || sheet.columns;
  const interval = walkCycleMs / cycle;
  let best = interval;
  let bestScore = Infinity;
  // Look only a few frames ahead. Pick a planted drawing with its legs and
  // arms closest to the standing pose, then decelerate into it.
  for (let steps = 1; steps <= Math.ceil(cycle * 0.105); steps++) {
    const advance = interval * steps;
    const frame = spriteFrame(
      sheet,
      stride.direction,
      true,
      gaitTimeForSheet(sheet, stride.time + advance),
    );
    const index = frame.row * sheet.columns + frame.column;
    const score = profile.landings[index] + steps * 0.55;
    if (score < bestScore) {
      best = advance;
      bestScore = score;
    }
  }
  return best;
}

// Land the last step before switching to the drawn standing pose. This keeps
// one actor's stride independent of the other's and never blends two bodies.
export function createFootfalls() {
  const actors = new Map();
  return (actor, sheet, now) => {
    const previous = actors.get(actor.id);
    if (!sheet?.rootAligned || !["walk", "run"].includes(sheet.action)) {
      actors.delete(actor.id);
      return actor;
    }
    if (actor.moving) {
      let lead = 0;
      if (
        previous &&
        actor.time >= previous.clock &&
        actor.direction === previous.stride.direction &&
        bodyOf(actor.art) === bodyOf(previous.stride.art)
      ) {
        // Resume from the footfall already on screen. Let real travel catch
        // up over the next few steps, without rewinding an animated foot.
        lead =
          previous.stopped == null
            ? Math.max(0, previous.lead - (actor.time - previous.clock) * 0.6)
            : now - previous.stopped < settleMs
              ? Math.max(0, previous.rendered - actor.time)
              : 0;
      }
      const pose = lead ? { ...actor, time: actor.time + lead } : actor;
      actors.set(actor.id, {
        stride: pose,
        sheet,
        stopped: null,
        clock: actor.time,
        lead,
      });
      return pose;
    }
    if (!previous) return actor;
    const stride = previous.stride;
    if (previous.stopped == null) {
      previous.stopped = now;
      previous.advance = closingStep(stride, previous.sheet);
    }
    const age = now - previous.stopped;
    if (
      age >= settleMs ||
      Math.hypot(stride.x - actor.x, stride.z - actor.z) > 0.8 ||
      bodyOf(stride.art) !== actor.art
    ) {
      actors.delete(actor.id);
      return actor;
    }
    // The actual collision position stays planted and ready for the next input.
    const t = age / settleMs;
    previous.rendered = stride.time + previous.advance * (1 - (1 - t) ** 2);
    return {
      ...actor,
      art: stride.art,
      direction: stride.direction,
      moving: true,
      time: previous.rendered,
    };
  };
}
