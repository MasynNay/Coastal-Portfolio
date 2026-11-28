import {
  trampolineMotion,
  scheduleFlip,
  flipDuration,
  mountTime,
  bounceDuration,
  trampolineFrameTime,
} from "./TrampolineMotion";
import { artwork } from "./art";
import looks from "./Appearances.json";
import { createPlayground, ziplineCable } from "./Playground";
import { townProps } from "./TownLayout";

test.each([
  [0, "backflip", -1],
  [0.4, "frontflip", 1],
  [0.9, "full", -1],
])(
  "Q queues a %s trick with actual authored takeoff, tuck, rotation and landing",
  (roll, kind, sign) => {
    const trick = scheduleFlip(mountTime + 150, null, () => roll);
    expect(trick.kind).toBe(kind);
    expect(trick.at - mountTime).toBe(bounceDuration);
    const timeline = Array.from({ length: 25 }, (_, i) =>
      trampolineMotion(trick.at + (i * flipDuration) / 25, trick),
    );
    expect(new Set(timeline.map((p) => p.frame)).size).toBeGreaterThan(10);
    expect(Math.max(...timeline.map((p) => p.lift))).toBeGreaterThan(1.4);
    expect(sign * timeline[14].rotation).toBeGreaterThan(2);
    expect(timeline[0].lift).toBe(0);
    expect(timeline.at(-1).lift).toBe(0);
    expect(trampolineMotion(trick.at + flipDuration, trick).kind).toBeNull();
    expect(
      kind === "full" ? new Set(timeline.map((p) => p.direction)).size : 2,
    ).toBeGreaterThan(1);
  },
);
test("all 15 looks have a complete trampoline pose sequence", () => {
  for (const look of looks) {
    const sheet = artwork[look.asset + "-board-trick"];
    expect(sheet).toBeDefined();
    const times = Array.from({ length: 15 }, (_, i) =>
      trampolineFrameTime(sheet, i),
    );
    expect(new Set(times).size).toBe(15);
    expect(times.at(-1)).toBeLessThan(sheet.cycleFrames * sheet.frameMs);
  }
});
test("zipline trolley and suspended rider travel together, then return to the original location", () => {
  const prop = townProps.find((p) => p.id === "zipline"),
    ride = createPlayground(),
    origin = { x: prop.x, z: prop.z + 1 };
  ride.start(prop, origin, null, 0, { character: "fitzgerald" });
  const start = ride.snapshot(2500),
    end = ride.snapshot(5000);
  expect(start.player.hanging).toBe(true);
  expect(end.player.hanging).toBe(true);
  expect(end.player.x).toBeGreaterThan(start.player.x + 2);
  expect(end.player.x).toBeCloseTo(ziplineCable(prop, end.trolley).x);
  expect(ride.snapshot(8000).done).toBe(true);
  expect(ride.stop()).toEqual(origin);
});
