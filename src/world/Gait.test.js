import {
  settledBaselines,
  advanceGait,
  createFootfalls,
  runningContactLift,
  gaitTimeForSheet,
  walkCycleMs,
  runCycleMs,
} from "./Gait";
import { walkSpeed, runSpeed } from "./Movement";
import appearances from "./Appearances.json";
import timing from "./Gait.json";
import sheets from "./SpriteSheets.json";
import { spriteFrame } from "./animation";
import { artwork } from "./art";
import runPhases from "./RunPhases.json";
import contacts from "./GaitContacts.json";

test("stride settling stays in its own direction and never moves the idle column", () => {
  const values = [
    100, 100, 100, 100, 100, 100, 100, 100, 72, 132, 132, 132, 132, 132, 132,
    132, 132, 143,
  ];
  const sheet = {
    rows: 2,
    columns: 9,
    cycleFrames: 8,
    bodyHeight: 96,
    rootAligned: true,
  };
  expect(settledBaselines(sheet, values)).toEqual(values);
  const jump = [...values];
  jump[0] = 109;
  const result = settledBaselines(sheet, jump);
  expect(result[0]).toBeLessThan(109);
  expect(result[1]).toBe(result[7]);
  expect(result.slice(8)).toEqual(values.slice(8));
  expect(jump[0]).toBe(109);
});

test("every family walk and run loop has a bounded vertical origin change, including at wraparound", () => {
  for (const { character } of appearances.filter((a) => a.default)) {
    for (const id of [character, character + "-run"]) {
      const sheet = artwork[id];
      expect(sheet.rows).toBe(8);
      expect(sheet.cycleFrames).toBeGreaterThanOrEqual(48);
      let max = 0;
      for (let row = 0; row < sheet.rows; row++) {
        const start = row * sheet.columns;
        for (let i = 0; i < sheet.cycleFrames; i++) {
          max = Math.max(
            max,
            Math.abs(
              sheet.baselines[start + i] -
                sheet.baselines[start + ((i + 1) % sheet.cycleFrames)],
            ),
          );
        }
        expect(sheet.baselines[start + sheet.idleFrame]).toEqual(
          contacts[id].baselines[start + sheet.idleFrame],
        );
      }
      expect(max).toBeLessThanOrEqual(2.12);
    }
  }
});

test("the hoodie sprite has two short aerial arcs registered to its own contact baseline", () => {
  const run = sheets["masyn-run"];
  const offsets = run.baselines.slice(0, run.cycleFrames);
  const perDrawing = run.keyFrameStep;
  expect(run.footfallProfile).toBe(true);
  expect(run.baselines).toHaveLength(run.rows * run.columns);
  for (const firstAirborneSample of [24, 54]) {
    expect(offsets[firstAirborneSample + 1]).toBeGreaterThan(
      offsets[firstAirborneSample],
    );
    const samples = offsets.slice(
      firstAirborneSample,
      firstAirborneSample + perDrawing,
    );
    expect(Math.max(...samples) - Math.min(...samples)).toBeLessThanOrEqual(5);
  }
  expect(runningContactLift(run, true, 376, 2.25)).toBe(0);
});

test("Masyn costume run cycles preserve all drawn poses while aligning footfall phase", () => {
  for (const [asset, offsets] of Object.entries(runPhases)) {
    const sheet = artwork[asset];
    for (let direction = 0; direction < 8; direction++) {
      const frames = Array.from({ length: sheet.cycleFrames }, (_, i) =>
        spriteFrame(sheet, direction, true, (i + 0.1) * sheet.frameMs),
      );
      expect(new Set(frames.map((f) => f.column)).size).toBe(sheet.cycleFrames);
      expect(frames[0].column).toBe(offsets[frames[0].row]);
      expect(spriteFrame(sheet, direction, false, 0).column).toBe(
        sheet.idleFrame,
      );
    }
  }
});

test("each outfit lands its own last step without moving the player or holding an action", () => {
  const sample = createFootfalls();
  for (const { asset } of appearances) {
    const stride = {
      id: asset,
      x: 4,
      z: 5,
      art: asset + "-run",
      moving: true,
      time: 300,
      direction: 2,
    };
    const standing = { ...stride, art: asset, moving: false, time: 0 };
    expect(sample(stride, sheets[stride.art], 100)).toBe(stride);
    expect(sample(standing, sheets[asset], 110)).toMatchObject({
      x: 4,
      z: 5,
      art: stride.art,
      time: 300,
    });
    expect(sample(standing, sheets[asset], 170).time).toBeGreaterThan(300);
    expect(sample(standing, sheets[asset], 226)).toBe(standing);
    sample(stride, sheets[stride.art], 250);
    const fishing = { ...standing, art: asset + "-fish" };
    expect(sample(fishing, sheets[fishing.art], 260)).toBe(fishing);
    expect(sample(standing, sheets[asset], 270)).toBe(standing);
  }
});

test("a running stride takes its intended real time instead of being accelerated twice", () => {
  const runClock = advanceGait((runSpeed * runCycleMs) / 1000, true);
  const walkClock = advanceGait((walkSpeed * walkCycleMs) / 1000);
  expect(runClock).toBeCloseTo(walkCycleMs);
  expect(walkClock).toBeCloseTo(walkCycleMs);
  expect(runCycleMs).toBeLessThan(walkCycleMs);
  // Keep a purposeful jog rather than the previous ~583 ms leg cycle.
  expect(runCycleMs).toBeGreaterThanOrEqual(850);
  expect(advanceGait(0, true)).toBe(0);
});

test("rapidly restarting a run continues the visible last step without reversing phase", () => {
  const sample = createFootfalls();
  const run = artwork["masyn-run"];
  const stand = artwork.masyn;
  const mover = {
    id: "masyn",
    art: run.id,
    x: 1,
    z: 2,
    time: 300,
    moving: true,
    direction: 2,
  };
  const stopped = { ...mover, art: stand.id, moving: false };
  sample(mover, run, 0);
  sample(stopped, stand, 20);
  const end = sample(stopped, stand, 90);
  expect(end.time).toBeGreaterThan(mover.time);
  const restart = sample({ ...mover, time: mover.time + 1 }, run, 100);
  expect(restart.time).toBeCloseTo(end.time);
  const further = sample({ ...mover, time: mover.time + 12 }, run, 120);
  expect(further.time).toBeGreaterThan(restart.time);
  expect(sample({ ...mover, time: 700 }, run, 450).time).toBe(700);
});

test("every outfit keeps the same leading foot when switching between walk/run or a loading fallback", () => {
  for (const { asset } of appearances) {
    const walk = sheets[asset],
      run = sheets[asset + "-run"];
    expect(walk.frameMs * walk.cycleFrames).toBe(timing.walkCycleMs);
    expect(run.frameMs * run.cycleFrames).toBe(timing.runCycleMs);
    expect(walk.cycleFrames).toBe(48);
    expect(run.cycleFrames).toBe(asset === "masyn" ? 60 : 48);
    for (let phase = 0; phase < walk.cycleFrames; phase++) {
      const clock = ((phase + 0.25) / walk.cycleFrames) * walkCycleMs;
      for (let direction = 0; direction < 8; direction++) {
        const a = spriteFrame(
          walk,
          direction,
          true,
          gaitTimeForSheet(walk, clock),
        );
        const b = spriteFrame(
          run,
          direction,
          true,
          gaitTimeForSheet(run, clock),
        );
        expect(b.row).toBe(a.row);
        expect(b.flip).toBe(a.flip);
        expect(b.column).toBe(
          Math.floor(((phase + 0.25) / walk.cycleFrames) * run.cycleFrames),
        );
        expect(a.column).toBe(phase);
      }
    }
  }
});

test("locomotion timing does not change casting, mount, vehicle or ability animations", () => {
  for (const action of [
    "fish",
    "surf",
    "bike",
    "board-trick",
    "ability",
    "ride",
  ])
    expect(gaitTimeForSheet({ action, columns: 8, frameMs: 95 }, 736)).toBe(
      736,
    );
});

test("adding actual poses changes sampling detail without changing stride duration", () => {
  for (const action of ["walk", "run"]) {
    const cycle = timing[action + "CycleMs"];
    for (const count of [8, 16, 32]) {
      const sheet = {
        action,
        cycleFrames: count,
        columns: count + 1,
        frameMs: cycle / count,
        rows: 8,
        layout: "eight",
      };
      const time = gaitTimeForSheet(sheet, walkCycleMs * 0.75);
      expect(spriteFrame(sheet, 0, true, time).column).toBe(count * 0.75);
      const distance =
        ((action === "run" ? runSpeed : walkSpeed) * cycle) / 1000;
      expect(
        gaitTimeForSheet(sheet, advanceGait(distance, action === "run")),
      ).toBeCloseTo(cycle);
    }
  }
});
