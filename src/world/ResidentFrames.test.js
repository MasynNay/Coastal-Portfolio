import {
  anatomyFor,
  residentCell,
  strideCells,
  turnCells,
} from "./ResidentFrames";
import { habitatPlacement, sampleHabitatMotion } from "./HabitatPlacement";
import { fishSpecies } from "./Fish";
import { bugSpecies } from "./Bugs";

test("swimmers bank on both sides and only reverse at the final inward pose", () => {
  const [fish] = habitatPlacement(
    { name: "Clownfish", category: "Fish" },
    1,
    "",
    true,
  );
  const seen = new Set();
  let prior,
    turns = [];
  for (let i = 0; i <= 15 * 60; i++) {
    const pose = sampleHabitatMotion(fish, i / 60);
    const cell = residentCell(pose, true);
    seen.add(cell);
    if (prior && prior.facing !== pose.facing) {
      turns.push(cell);
    }
    prior = pose;
  }
  expect(turns).toEqual([
    strideCells + turnCells - 1,
    strideCells + turnCells - 1,
  ]);
  expect(seen.size).toBe(strideCells + turnCells);
});
test("each creature gets a motion program and can access the full stroke strip", () => {
  const rigs = new Set();
  for (const [group, aquatic] of [
    [bugSpecies, false],
    [fishSpecies, true],
  ]) {
    for (const entry of group) {
      const [animal] = habitatPlacement(entry, 1, "terrarium", aquatic);
      rigs.add(anatomyFor(entry, animal.motion));
    }
  }
  for (const kind of [
    "hop",
    "stalk",
    "crawl",
    "dart",
    "flutter",
    "paddle",
    "fish",
    "ray",
    "ribbon",
    "hover",
    "drift",
    "bottom",
    "attached",
    "jet",
  ])
    expect(rigs.has(kind)).toBe(true);
  for (let i = 0; i < strideCells; i++)
    expect(residentCell({ stride: (i + 0.5) / strideCells }, false)).toBe(i);
});
test("a climbing spider keeps its angle across a branch joint", () => {
  const [animal] = habitatPlacement(
    { name: "Pebble", category: "Spiders" },
    1,
    "terrarium",
  );
  const { steps, offset } = animal.route;
  const joint = steps.find(
    (step, i) =>
      i &&
      step.kind === "walk" &&
      steps[i - 1].kind === "walk" &&
      step.to[1] - step.from[1] > 5,
  );
  const sample = (dt) => sampleHabitatMotion(animal, joint.start - offset + dt);
  expect(sample(-0.0001).slope).toBeCloseTo(sample(0.0001).slope, 3);
  expect(sample(joint.seconds * 0.5).slope).toBeGreaterThan(0.5);
});
