import { habitatPlacement, sampleHabitatMotion } from "./HabitatPlacement";
import { habitatSurfaces } from "./HabitatSurfaces";
import { bugSpecies } from "./Bugs";
import { fishSpecies } from "./Fish";
import frames from "./HabitatFrames.json";
import art from "./CollectionArt.json";

const spider = { name: "Velvet", category: "Spiders" };
const atTime = (resident, step, fraction) =>
  sampleHabitatMotion(
    resident,
    (step.start +
      resident.route.duration -
      resident.route.offset +
      step.seconds * fraction) %
      resident.route.duration,
  );

test("spiders walk and land on mapped surfaces in each backdrop", () => {
  for (const [home, surfaces] of Object.entries(habitatSurfaces)) {
    const residents = habitatPlacement(spider, 100, home);
    expect(residents).toHaveLength(8);
    const resident = residents[0];
    expect(resident.placement).toBe("surface");
    for (const step of resident.route.steps) {
      expect(surfaces[0]).toContain(step.from);
      expect(surfaces[0]).toContain(step.to);
      const middle = atTime(resident, step, 0.5);
      expect(middle.top).toBeLessThanOrEqual(middle.ground);
      expect(middle.lift > 0).toBe(step.kind === "hop");
      expect(middle.top < middle.ground).toBe(step.kind === "hop");
    }
  }
});

test.each(["Butterflies", "Dragonflies"])(
  "%s stop flapping when they land",
  (category) => {
    for (const [home, surfaces] of Object.entries(habitatSurfaces)) {
      const [resident] = habitatPlacement(
        { name: "Visitor", category },
        1,
        home,
      );
      for (const step of resident.route.steps) {
        const pose = atTime(resident, step, 0.5);
        const perching = step.kind === "rest";
        const atPerch = surfaces
          .flat()
          .some(([x, y]) => x === pose.left && y === pose.top);
        expect(pose.stride === 0 && atPerch).toBe(perching);
        expect(pose.air).toBe(!perching);
      }
    }
  },
);

test("swimmers cross the tank while bottom dwellers and attached residents stay near a real surface", () => {
  const resident = (name, category) =>
    habitatPlacement({ name, category }, 1, "", true)[0];
  const crab = resident("Blue crab", "Shellfish");
  const star = resident("Cushion sea star", "Other aquatic life");
  const clam = resident("Little giant clam", "Shellfish");
  const fish = resident("Clownfish", "Fish");
  const ray = resident("Spotted eagle ray", "Other aquatic life");
  const jelly = resident("Moon jellyfish", "Other aquatic life");
  const samples = (animal) =>
    Array.from({ length: 150 }, (_, i) => sampleHabitatMotion(animal, i / 5));
  const range = (poses, key) =>
    Math.max(...poses.map((p) => p[key])) -
    Math.min(...poses.map((p) => p[key]));
  const openWater = samples(fish);
  expect(range(openWater, "left")).toBeGreaterThan(60);
  expect(new Set(openWater.map((p) => p.facing))).toEqual(new Set([-1, 1]));
  expect(samples(crab).every((p) => !p.lift && p.top >= 90)).toBe(true);
  expect(range(samples(star), "left")).toBeLessThan(
    range(samples(crab), "left"),
  );
  expect(range(samples(clam), "left")).toBe(0);
  expect(samples(ray).every((p) => p.top > 60)).toBe(true);
  expect(range(samples(jelly), "top")).toBeGreaterThan(
    range(samples(jelly), "left"),
  );
});

test("leg animation continues between adjoining painted surfaces", () => {
  const [crab] = habitatPlacement(
    { name: "Blue crab", category: "Shellfish" },
    1,
    "",
    true,
  );
  const [first, next] = crab.route.steps.filter((step) => step.kind === "walk");
  const justBefore = atTime(crab, first, 0.99999);
  const justAfter = atTime(crab, next, 0.00001);
  expect(justBefore.stride).toBeCloseTo(justAfter.stride, 3);
  expect(justBefore.left).toBeCloseTo(justAfter.left, 2);
  expect(justBefore.top).toBeCloseTo(justAfter.top, 2);
});

test("every collectible has a contact for each painted frame and a valid motion", () => {
  for (const [aquatic, species] of [
    [false, bugSpecies],
    [true, fishSpecies],
  ])
    for (const entry of species) {
      const atlas = art[entry.art];
      const profile = frames[entry.art];
      expect(profile.revision).toBe(atlas.revision);
      expect(profile.contact).toHaveLength(atlas.columns);
      expect(profile.contact.every((value) => value > 0 && value <= 100)).toBe(
        true,
      );
      expect(
        profile.reversed.every((frame) => frame > 0 && frame < atlas.columns),
      ).toBe(true);
      for (const resident of habitatPlacement(entry, 8, "terrarium", aquatic)) {
        const pose = sampleHabitatMotion(resident, 4.3);
        expect(Number.isFinite(pose.stride)).toBe(true);
        expect(pose.left).toBeGreaterThan(0);
        expect(pose.left).toBeLessThan(100);
        expect(pose.top).toBeGreaterThan(0);
        expect(pose.top).toBeLessThan(100);
      }
    }
});
