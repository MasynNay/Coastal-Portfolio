import { planGlide, glideVisual, glideDurationMs, glideCamera } from "./Glide";
import { startAbility } from "./Abilities";
import { canStand } from "./navigation";
import { obstacles, roomObstacles } from "./config";
import { roomEntrance } from "./WorldLayout";
import { playerPose } from "./PlayerPose";
import { spriteFrame } from "./animation";
import sheets from "./SpriteSheets.json";

const actor = { id: "masyn", outfit: "home", x: 0, z: 9, direction: 0 };
test("airbending takes off, travels a full circle, lands on its start and uses directional art", () => {
  const effect = planGlide(startAbility(actor, 0), (p) =>
    canStand(p.x, p.z, obstacles),
  );
  expect(effect.radius).toBe(1.6);
  const positions = new Set(),
    directions = new Set(),
    phases = new Set();
  let farthest = 0;
  for (let time = 0; time < glideDurationMs; time += 20) {
    const f = glideVisual(effect, time);
    expect(canStand(f.x, f.z, obstacles)).toBe(true);
    phases.add(f.phase);
    positions.add(f.x.toFixed(2) + ":" + f.z.toFixed(2));
    farthest = Math.max(farthest, Math.hypot(f.x - actor.x, f.z - actor.z));
    const pose = playerPose({
      character: "masyn",
      outfit: "home",
      abilityEffect: effect,
      worldTime: time,
    });
    expect(pose).toBe(f.asset);
    const frame = spriteFrame(
      sheets[pose],
      f.direction,
      true,
      f.frame * sheets[pose].frameMs,
    );
    expect(frame.column).toBe(f.frame);
    if (f.phase === "gliding") directions.add(frame.row);
  }
  expect(phases).toEqual(new Set(["takeoff", "gliding", "landing"]));
  expect(directions.size).toBe(8);
  expect(positions.size).toBeGreaterThan(80);
  expect(farthest).toBeGreaterThan(3);
  expect(glideVisual(effect, 3250)).toMatchObject({
    x: actor.x,
    z: actor.z,
    phase: "landing",
  });
  expect(glideVisual(effect, 3899).lift).toBe(0);
  expect(glideVisual(effect, 3900)).toBe(null);
});
test("a planned circle stays within the room and cannot cross the perimeter fence", () => {
  for (const [position, inside, direction] of [
    [{ x: 27, z: 7 }, false, 2],
    [{ x: -27, z: 7 }, false, 6],
    [roomEntrance, true, 0],
  ]) {
    const check = (p) =>
      canStand(p.x, p.z, inside ? roomObstacles : obstacles, inside);
    const effect = planGlide(
      startAbility({ ...actor, ...position, direction }, 100),
      check,
    );
    expect(effect).not.toBe(null);
    for (let time = 100; time < 4000; time += 10) {
      const p = glideVisual(effect, time);
      expect(check(p)).toBe(true);
    }
  }
  expect(planGlide(startAbility(actor, 0), () => false)).toBe(null);
});
test("level takeoff and landing meet the arc without a jump in height or bank", () => {
  const effect = planGlide(startAbility(actor, 0), () => true);
  for (const t of [650, 3250]) {
    const a = glideVisual(effect, t - 0.001),
      b = glideVisual(effect, t);
    expect(a.lift).toBeCloseTo(b.lift, 5);
    expect(a.bank || 0).toBeCloseTo(b.bank || 0, 5);
  }
});
test("at maximum zoom the pilot and both tips stay inside phone, landscape and desktop canvases", () => {
  for (const [width, height] of [
    [320, 680],
    [844, 390],
    [1280, 800],
  ]) {
    for (let direction = 0; direction < 8; direction++) {
      const effect = planGlide(
        startAbility({ ...actor, direction }, 0),
        () => true,
      );
      const home = { x: effect.x, z: effect.z - 1 },
        scale =
          Math.max(width < 600 ? 28 : 13, Math.min(width / 25, height / 17)) *
          3;
      for (let t = 650; t < 3250; t += 60) {
        const pose = glideVisual(effect, t);
        const { unit, focus } = glideCamera(
          home,
          scale,
          width,
          height,
          0.55,
          pose,
          2.25,
        );
        const x = width / 2 + unit * (pose.x - focus.x),
          y = height * 0.55 + unit * (pose.z - focus.z);
        expect(Math.min(x, width - x) / unit).toBeGreaterThan(2.93);
        expect(y / unit - pose.lift).toBeGreaterThan(4.25);
        expect(height - y).toBeGreaterThan(0);
      }
      expect(
        glideCamera(
          home,
          scale,
          width,
          height,
          0.55,
          glideVisual(effect, 3899),
          2.25,
        ),
      ).toEqual({ unit: scale, focus: home });
    }
  }
});
