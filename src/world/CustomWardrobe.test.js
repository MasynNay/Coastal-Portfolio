import {
  cleanWardrobes,
  cleanLook,
  cleanOutfitSlots,
  customLookForAsset,
  deleteOutfitSlot,
  defaultLook,
  familyIds,
  presetLook,
  readOutfitSlots,
  readWardrobes,
  saveOutfitSlots,
  saveWardrobes,
  themes,
  upsertOutfitSlot,
  outfitSlotsKey,
  wardrobeKey,
} from "./CustomWardrobe";
import { styledSpriteFrame } from "./WardrobePainter";
import { artwork } from "./art";
import {
  blankPatch,
  cleanPatch,
  defaultInks,
  drawStitches,
  fillStitches,
  transformStitches,
  stamps,
} from "./ClothingPatch";

beforeEach(() => {
  localStorage.removeItem(wardrobeKey);
  localStorage.removeItem(outfitSlotsKey);
});

test("themes are available for each character without assigning another person's costume", () => {
  for (const character of familyIds) {
    expect(themes).toHaveLength(24);
    for (const theme of themes) {
      const look = presetLook(character, theme);
      expect(look.enabled).toBe(true);
      expect(!look.base || character === "masyn").toBe(true);
      expect(!!look.base || look.top !== "original").toBe(true);
      expect(!!look.base || look.bottom !== "original").toBe(true);
    }
  }
  expect(
    cleanLook("ezra", { base: "resume", hair: "spiky", hat: "missing" }),
  ).toMatchObject({ base: null, hair: "original", hat: "original" });
});

test("saved clothing slots remain separate, and the same look resolves for every action atlas", () => {
  const saved = saveWardrobes({
    masyn: { ...defaultLook, base: "resume", top: "fire", hat: "crown" },
    ezra: {
      ...defaultLook,
      base: "spider-ezra",
      hair: "halfUp",
      bottom: "denim",
    },
  });
  expect(readWardrobes()).toEqual(saved);
  for (const asset of Object.keys(artwork).filter((id) =>
    id.startsWith("costume-resume-"),
  ))
    expect(customLookForAsset(asset, saved)).toBe(saved.masyn);
  expect(customLookForAsset("costume-ezra-spider-climb", saved)).toBe(
    saved.ezra,
  );
  expect(customLookForAsset("fish-clown", saved)).toBeNull();
  expect(
    customLookForAsset("masyn-run", {
      masyn: { ...saved.masyn, enabled: false },
    }),
  ).toBeNull();
  expect(cleanWardrobes({ unknown: { top: "martial" } })).toEqual({});
});

test("outfit designer sanitizes custom fields and keeps named slots bounded", () => {
  const look = cleanLook("ezra", {
    ...defaultLook,
    topStyle: "jacket",
    bottomStyle: "utility",
    pattern: "checker",
    sleeves: "rolled",
    collar: "vNeck",
    motif: "wave",
    customTopColor: "#12ABef",
    customBottomColor: "not-a-color",
    accentColor: "#12345678",
  });
  expect(look).toMatchObject({
    topStyle: "jacket",
    bottomStyle: "utility",
    pattern: "checker",
    sleeves: "rolled",
    collar: "vNeck",
    motif: "wave",
    customTopColor: "#12abef",
    customBottomColor: null,
    accentColor: "#c7a14f",
  });
  const cleaned = cleanOutfitSlots({
    ezra: [
      { id: "okay", name: "  A   very   long   name  ", look },
      { id: "bad id!", name: "ignored", look },
      ...Array.from({ length: 12 }, (_, index) => ({
        id: `extra-${index}`,
        look,
      })),
    ],
    unknown: [{ look }],
  });
  expect(cleaned.ezra).toHaveLength(8);
  expect(cleaned.ezra[0].name).toBe("A very long name");
  const saved = upsertOutfitSlot("ezra", "  My   Jacket  ", look);
  expect(saved.ezra[0].name).toBe("My Jacket");
  expect(readOutfitSlots()).toEqual(saved);
  const removed = deleteOutfitSlot("ezra", saved.ezra[0].id);
  expect(removed.ezra).toEqual([]);
  expect(saveOutfitSlots({ unknown: [{ look }] })).toEqual({});
});

test("wardrobe recoloring preserves transparent margins, face pixels and authored frame anchors", () => {
  const { cw, ch, anchors } = artwork.masyn;
  const center = anchors[0];
  const pixels = new Uint8ClampedArray(cw * ch * 4);
  const put = (x, y, rgba) => pixels.set(rgba, (y * cw + x) * 4);
  const get = (x, y) =>
    Array.from(pixels.slice((y * cw + x) * 4, (y * cw + x) * 4 + 4));
  put(center, 55, [225, 151, 94, 255]); // face
  put(center, 78, [24, 94, 67, 255]); // hoodie
  put(center, 105, [44, 65, 87, 255]); // trousers
  put(center + 1, 106, [0, 0, 0, 0]); // transparent region
  const context = {
    drawImage: jest.fn(),
    getImageData: () => ({ data: pixels }),
    putImageData: jest.fn(),
  };
  const getContext = jest
    .spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockReturnValue(context);
  try {
    const result = styledSpriteFrame(
      {},
      { ...artwork.masyn, revision: "wardrobe-test" },
      { row: 0, column: 0, flip: true },
      { ...defaultLook, top: "fire", bottom: "sand" },
      0,
    );
    expect(result).not.toBeNull();
    expect(get(center, 55)).toEqual([225, 151, 94, 255]);
    expect(get(center, 78)).not.toEqual([24, 94, 67, 255]);
    expect(get(center, 105)).not.toEqual([44, 65, 87, 255]);
    expect(get(center + 1, 106)).toEqual([0, 0, 0, 0]);
    expect(result.sheet.fixedFrame).toEqual({ row: 0, column: 0, flip: true });
    expect(result.sheet.anchors[0]).toBe(center);
    expect(result.sheet.baselines[0]).toBe(artwork.masyn.baselines[0]);
  } finally {
    getContext.mockRestore();
  }
});

test("front, back and flipped frames paint the right patch without erasing skin or transparency", () => {
  const sheet = {
    ...artwork.masyn,
    revision: "patch-test",
    bodyHeight: 96,
    cw: 64,
    ch: 144,
    anchors: [32],
    baselines: [128],
    headTops: [32],
  };
  const pixels = new Uint8ClampedArray(sheet.cw * sheet.ch * 4);
  const index = (x, y) => 4 * (y * sheet.cw + x);
  const pixel = (x, y) =>
    Array.from(pixels.slice(index(x, y), index(x, y) + 4));
  const context = {
    drawImage: jest.fn(),
    getImageData: () => ({ data: pixels }),
    putImageData: jest.fn(),
  };
  const spy = jest
    .spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockReturnValue(context);
  const patch = {
    front: "10000000".repeat(8),
    back: "20000000".repeat(8),
    inks: ["#ff0000", "#00ff00", "#0000ff"],
  };
  const cloth = [70, 120, 110, 255],
    skin = [230, 150, 98, 255];
  function render(direction, flip, styles = {}) {
    pixels.fill(0);
    for (let y = 68; y < 94; y++)
      for (let x = 24; x < 40; x++) pixels.set(cloth, index(x, y));
    pixels.set(skin, index(24, 82));
    pixels.set([4, 5, 6, 100], index(25, 82));
    const alpha = pixels.filter((_, i) => i % 4 === 3);
    expect(
      styledSpriteFrame(
        {},
        sheet,
        { row: 0, column: 0, flip },
        cleanLook("masyn", { patch, ...styles }),
        direction,
      ),
    ).not.toBeNull();
    expect(pixels.filter((_, i) => i % 4 === 3)).toEqual(alpha);
    expect(pixel(24, 82)).toEqual(skin);
    expect(pixel(25, 82)).toEqual([4, 5, 6, 100]);
    expect(pixel(23, 80)).toEqual([0, 0, 0, 0]);
  }
  try {
    render(0, false);
    expect(pixel(24, 80)).toEqual([245, 0, 0, 255]);
    expect(pixel(38, 80)).toEqual(cloth);
    render(4, false);
    expect(pixel(24, 80)).toEqual([0, 245, 0, 255]);
    render(0, true);
    expect(pixel(38, 80)).toEqual([245, 0, 0, 255]);
    expect(pixel(24, 80)).toEqual(cloth);
    render(2, false);
    expect(pixel(24, 80)).toEqual(cloth);
    render(0, false, { motif: "moon", pattern: "checker" });
    // The top of the moon sits in row 0, columns 2–4. The checker
    // underneath is clear at the center and filled to the right.
    expect(pixel(26, 80)).toEqual(cloth);
    expect(pixel(32, 80)).toEqual([191, 155, 76, 255]);
    expect(pixel(38, 80)).toEqual([191, 155, 76, 255]);
  } finally {
    spy.mockRestore();
  }
});

test("freehand strokes fill skipped cells and mirror on both sides of the grid", () => {
  const line = drawStitches(blankPatch, 0, 56, "3", true);
  expect(line).toBe("30000003".repeat(8));
  expect(drawStitches(line, 56, 0, "0", true)).toBe(blankPatch);
  expect(drawStitches(blankPatch, 0, 63, "2", false)).toBe(
    "200000000".repeat(7) + "2",
  );
  for (const rows of Object.values(stamps))
    expect(cleanPatch({ front: rows.join("") }).front).not.toBe(blankPatch);
});
test("bucket fill respects corners, edges, color boundaries, mirrored starts and erasing", () => {
  const grid = ["01111110", "10111101", "11111111".repeat(6)].join("");
  expect(fillStitches(grid, 0, "3", true)).toBe("31111113" + grid.slice(8));
  expect(fillStitches(grid, 7, "2", false)).toBe("01111112" + grid.slice(8));
  expect(fillStitches(grid, 3, "0", true)).toBe(blankPatch);
  expect(fillStitches(blankPatch, 63, "1", false)).toBe("1".repeat(64));
  expect(fillStitches(grid, 0, "0", false)).toBe(grid);
});
test("a clockwise rotation turns a left edge into a top edge and repeated transforms preserve every ink", () => {
  expect(transformStitches("20000000".repeat(8), true)).toBe(
    "2".repeat(8) + "0".repeat(56),
  );
  const fish = stamps.Fish.join("");
  expect(transformStitches(transformStitches(fish, false), false)).toBe(fish);
  expect(
    Array.from({ length: 4 }).reduce((g) => transformStitches(g, true), fish),
  ).toBe(fish);
});
test("legacy and invalid patch saves are bounded and duplicate slot ids remain individually editable", () => {
  const patch = {
    front: "0".repeat(65),
    back: "9".repeat(64),
    inks: ["#ABCDEF", false, "red", "#123123"],
  };
  expect(cleanLook("masyn", { patch, top: ["air"] })).toMatchObject({
    top: "original",
    patch: {
      front: blankPatch,
      back: blankPatch,
      inks: ["#abcdef", ...defaultInks.slice(1)],
    },
  });
  const slots = cleanOutfitSlots({
    masyn: [
      { id: "a", look: { top: "night" } },
      { id: "a", look: { top: "gold" } },
    ],
  }).masyn;
  expect(slots[0].id).not.toBe(slots[1].id);
  expect(slots[0].look.patch).toEqual(cleanPatch());
  expect(slots[0].look.top).toBe("night");
});
test("a full closet keeps all eight designs and still allows intentional updates", () => {
  for (let i = 0; i < 8; i++) upsertOutfitSlot("masyn", "Look " + i, {});
  const before = readOutfitSlots();
  expect(() => upsertOutfitSlot("masyn", "Overflow", {})).toThrow(/full/);
  expect(readOutfitSlots()).toEqual(before);
  const id = before.masyn[7].id;
  const updated = upsertOutfitSlot("masyn", "Revised", { top: "rose" }, id);
  expect(updated.masyn).toHaveLength(8);
  expect(updated.masyn[7]).toMatchObject({
    id,
    name: "Revised",
    look: { top: "rose" },
  });
  expect(() => upsertOutfitSlot("masyn", "stale", {}, "lost")).toThrow(
    /removed/,
  );
});
test("failed reads and writes never replace the stored closet", () => {
  localStorage.setItem(outfitSlotsKey, "broken");
  expect(readOutfitSlots()).toEqual({});
  expect(() => upsertOutfitSlot("masyn", "New", {})).toThrow(/read/);
  expect(localStorage.getItem(outfitSlotsKey)).toBe("broken");
  localStorage.removeItem(outfitSlotsKey);
  const before = upsertOutfitSlot("masyn", "Old", {});
  const spy = jest
    .spyOn(Storage.prototype, "setItem")
    .mockImplementation(() => {
      throw Error("quota");
    });
  try {
    expect(() => deleteOutfitSlot("masyn", before.masyn[0].id)).toThrow(
      /storage/,
    );
    expect(readOutfitSlots()).toEqual(before);
  } finally {
    spy.mockRestore();
  }
});
