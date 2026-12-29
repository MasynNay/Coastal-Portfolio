import { artwork } from "./art";
import { spriteFrame } from "./animation";
import { familyIds, cleanLook } from "./CustomWardrobe";
import { dyePixel, fabrics, threadLight } from "./Fabric";
import { locateHead, everydayCloth } from "./GarmentFit";
import { paintAccessories } from "./WardrobeAccessories";
import { previewPose, previewTiming } from "./WardrobePreview";
import { walkCycleMs, runCycleMs } from "./Gait";

test("turntable reaches every authored walk and run frame once per angle at island cadence", () => {
  for (const character of familyIds) {
    for (const action of ["walk", "run"]) {
      const sheet = artwork[character + (action === "walk" ? "" : "-run")];
      const { count, frames, interval } = previewTiming(sheet, action, -1);
      expect(count).toBe(sheet.cycleFrames * 8);
      expect(interval * frames).toBeCloseTo(
        action === "walk" ? walkCycleMs : runCycleMs,
      );
      const seen = new Set();
      for (let i = 0; i < count; i++) {
        const { view, time } = previewPose(sheet, action, -1, i);
        const frame = spriteFrame(sheet, view, true, time);
        seen.add(view + "/" + frame.column);
      }
      expect(seen.size).toBe(count);
      expect(previewPose(sheet, action, -1, count)).toEqual(
        previewPose(sheet, action, -1, 0),
      );
    }
  }
});

test("the pose turntable visits eight angles while a wave follows its authored sequence", () => {
  expect(previewTiming(artwork.masyn, "pose", -1).count).toBe(8);
  const wave = artwork["masyn-wave"];
  const { count } = previewTiming(wave, "wave", 0);
  expect(count).toBe(wave.sequence.length);
  for (let i = 0; i < count; i++) {
    const pose = previewPose(wave, "wave", 0, i);
    const frame = spriteFrame(wave, pose.view, true, pose.time);
    expect(frame.row * wave.columns + frame.column).toBe(wave.sequence[i]);
  }
});

test("opaque crown tracks the direction of lean, ignoring a raised hand, thin edges and missing art", () => {
  const sheet = { cw: 64, ch: 144, pixelArt: true, bodyHeight: 96 };
  const pixels = new Uint8ClampedArray(64 * 144 * 4);
  const mark = (x, y, a) => {
    pixels[4 * (y * 64 + x) + 3] = a;
  };
  expect(locateHead(pixels, sheet, 32, 32)).toEqual({
    x: 32,
    y: 32,
    measured: false,
  });
  for (let x = 0; x < 64; x++) mark(x, 25, 60);
  for (let x = 3; x <= 12; x++) mark(x, 26, 255);
  for (let y = 29; y <= 58; y++) for (let x = 19; x <= 50; x++) mark(x, y, 255);
  expect(locateHead(pixels, sheet, 32, 32)).toEqual({
    x: 35,
    y: 29,
    measured: true,
  });
});

test("illustrated clothing masks distinguish hair, light fabric, skin, mounts and dark seams", () => {
  expect(everydayCloth("ezra", 222, 183, 133, 45, 12, false)).toBe("top");
  expect(everydayCloth("ezra", 112, 61, 22, 42, 14, false)).toBeNull();
  expect(everydayCloth("mi-shell", 230, 205, 182, 48, 6, false)).toBe("top");
  expect(everydayCloth("mi-shell", 252, 180, 106, 52, 16, false)).toBeNull();
  expect(everydayCloth("fallyn", 246, 152, 73, 66, 16, false)).toBeNull();
  expect(everydayCloth("fitzgerald", 238, 175, 94, 73, 4, false)).toBe(
    "bottom",
  );
  expect(everydayCloth("masyn", 37, 57, 75, 68, 8, false)).toBe("bottom");
  expect(everydayCloth("masyn", 37, 57, 75, 68, 21, true)).toBeNull();
  expect(everydayCloth("masyn", 13, 92, 63, 51, 4, false)).toBe("top");
});

test("texture tiles have distinct stable highlights without changing opacity, dark outlines or patch ink", () => {
  const samples = new Set();
  for (const kind of Object.keys(fabrics)) {
    const tile = Array.from({ length: 120 }, (_, i) =>
      threadLight(kind, (i % 12) - 6, Math.floor(i / 12)),
    );
    expect(tile.every(Number.isFinite)).toBe(true);
    samples.add(tile.join("/"));
    const pixels = new Uint8ClampedArray([70, 120, 110, 196, 10, 18, 19, 255]);
    dyePixel(pixels, 0, null, "plain", kind, 0, 0, [255, 0, 0]);
    dyePixel(pixels, 4, [255, 255, 255], "plain", kind, 1, 0);
    expect(Array.from(pixels)).toEqual([245, 0, 0, 196, 10, 18, 19, 255]);
  }
  expect(samples.size).toBe(6);
  expect(
    cleanLook("masyn", { topFabric: "bad", bottomFabric: [], pattern: "dots" }),
  ).toMatchObject({
    topFabric: "original",
    bottomFabric: "original",
    pattern: "dots",
  });
});

test("accessories follow the head and the scarf animates below the face only during movement", () => {
  function render(
    column,
    action = "run",
    accessory = "scarf",
    hat = "original",
    x = 50,
  ) {
    const pixels = new Uint8ClampedArray(100 * 144 * 4);
    const sheet = {
      cw: 100,
      ch: 144,
      bodyHeight: 96,
      cycleFrames: 60,
      idleFrame: 60,
      action,
    };
    paintAccessories(
      pixels,
      sheet,
      cleanLook("masyn", { accessory, hat }),
      { x, y: 32 },
      50,
      { column, flip: false },
      2,
      "masyn",
    );
    const marks = [];
    for (let i = 3; i < pixels.length; i += 4)
      if (pixels[i]) marks.push((i - 3) / 4);
    return marks;
  }
  const first = render(0);
  expect(first.length).toBeGreaterThan(30);
  expect(Math.min(...first)).toBeGreaterThan(62 * 100);
  expect(render(7)).not.toEqual(first);
  expect(render(7, "salute")).toEqual(render(0, "salute"));
  expect(render(0, "walk", "none", "beanie", 53)).toEqual(
    render(0, "walk", "none", "beanie").map((i) => i + 3),
  );
});
test.each(["spin", "hop", "flip"])(
  "wardrobe %s uses the island's timed poses and returns to the first angle",
  (action) => {
    const sheet = artwork["masyn-board-trick"];
    const { count, frames } = previewTiming(sheet, action, -1);
    expect(count).toBe(8 * frames);
    const seen = new Set();
    for (let i = 0; i < count; i++) {
      const pose = previewPose(sheet, action, -1, i);
      seen.add(pose.view);
      const frame = spriteFrame(sheet, pose.view, true, pose.time);
      expect(frame.column).toBeLessThan(sheet.cycleFrames);
      expect(pose.lift).toBeGreaterThanOrEqual(0);
    }
    expect(seen.size).toBe(8);
    expect(previewPose(sheet, action, -1, count)).toEqual(
      previewPose(sheet, action, -1, 0),
    );
  },
);
