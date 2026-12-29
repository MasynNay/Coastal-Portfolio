import { bodyFor, createActorArt, packedBounds } from "./ActorArt";
import { artwork } from "./art";
import { spriteFrame } from "./animation";
import appearances from "./Appearances.json";
import fs from "fs";
import path from "path";

beforeEach(() =>
  jest
    .spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockImplementation(() => ({ drawImage: jest.fn() })),
);
afterEach(() => jest.restoreAllMocks());

test("the packed glide keeps every anchor at the identical world coordinate and has no overlap", () => {
  const cache = createActorArt(artwork);
  let bytes = 0,
    original = 0;
  for (const id of ["glide-launch", "ability-glide", "glide-land"]) {
    const sheet = artwork[id],
      [left, top, width, height] = packedBounds(sheet);
    const texture = cache.prepare({}, sheet);
    const pose = cache.resolve(id, () => texture);
    const calls =
      HTMLCanvasElement.prototype.getContext.mock.results.at(-1).value.drawImage
        .mock.calls;
    expect(calls).toHaveLength(sheet.columns * sheet.rows);
    expect(texture.width).toBeLessThanOrEqual(4096);
    expect(texture.height).toBeLessThanOrEqual(4096);
    original += sheet.columns * sheet.cw * sheet.ch * sheet.rows * 4;
    bytes += texture.width * texture.height * 4;
    for (let i = 0; i < calls.length; i++) {
      const col = i % sheet.columns,
        row = Math.floor(i / sheet.columns);
      expect(calls[i].slice(1)).toEqual([
        col * sheet.cw + left,
        row * sheet.ch + top,
        width,
        height,
        col * width,
        row * height,
        width,
        height,
      ]);
      expect(pose.sheet.baselines[i] + top).toBe(sheet.footY);
      expect(pose.sheet.anchors[i] + left).toBe(sheet.anchors[i]);
    }
    expect(packedBounds({ ...sheet, revision: "replacement" })).toBeNull();
  }
  expect(bytes / original).toBeLessThan(0.35);
});

test("every player action falls back to the corresponding costume after eviction, including all eight idle rows", () => {
  const cache = createActorArt(artwork);
  for (const { asset } of appearances) {
    const sheet = artwork[asset];
    cache.prepare({}, sheet);
    const unavailable = () => null;
    for (const [id] of Object.entries(artwork).filter(
      ([id]) => bodyFor(id) === asset,
    )) {
      const result = cache.resolve(id, unavailable);
      expect(result.id).toBe(asset);
      expect(result.still).toBe(true);
      for (let direction = 0; direction < 8; direction++) {
        const idle = spriteFrame(result.sheet, direction, false, 0),
          before = spriteFrame(sheet, direction, false, 0);
        expect(idle).toEqual({ ...before, column: 0 });
        expect(result.sheet.anchors[idle.row]).toBe(
          sheet.anchors[before.row * sheet.columns + before.column],
        );
      }
    }
  }
  expect(
    cache.resolve("ability-glide", () => null, "costume-airbender").id,
  ).toBe("costume-airbender");
  expect(cache.resolve("ability-money", () => null, "mi-shell").id).toBe(
    "mi-shell",
  );
  cache.clear();
  expect(cache.resolve("masyn-run", () => null)).toBeNull();
});

test("cold outfit changes stay with the correct family member and fishing prioritizes a mounted fallback", () => {
  const cache = createActorArt(artwork);
  for (const person of appearances.filter((a) => a.default))
    cache.prepare({}, artwork[person.asset]);
  for (const { asset, character } of appearances)
    expect(cache.resolve(asset + "-run", () => null).id).toBe(character);
  const fish = cache.resolve("fallyn-fish-surf", (id) =>
    id === "fallyn-surf" ? {} : null,
  );
  expect(fish.id).toBe("fallyn-surf");
});

test("every gameplay and climb animation addresses valid cells of the shipped atlas", () => {
  const sheets = {
    ...require("./SpriteSheets.json"),
    ...require("./ClimbArt.json"),
  };
  const failures = [];
  for (const [id, sheet] of Object.entries(sheets)) {
    const file = fs.readFileSync(path.join(process.cwd(), "public", sheet.src));
    const columns = sheet.columns || 4;
    if (
      file.readUInt32BE(16) !== sheet.cw * columns ||
      file.readUInt32BE(20) !== sheet.ch * sheet.rows
    )
      failures.push(id + " dimensions");
    for (let d = 0; d < 8; d++) {
      for (let i = -1; i <= (sheet.sequence?.length || columns); i++) {
        const f = spriteFrame(
          sheet,
          d,
          i >= 0,
          Math.max(0, i) * (sheet.frameMs || 90),
        );
        if (
          !Number.isInteger(f.row) ||
          !Number.isInteger(f.column) ||
          f.column < 0 ||
          f.column >= columns ||
          f.row < 0 ||
          f.row >= sheet.rows
        )
          failures.push(id + " " + d + "/" + i);
      }
    }
  }
  expect(failures.slice(0, 10)).toEqual([]);
});
