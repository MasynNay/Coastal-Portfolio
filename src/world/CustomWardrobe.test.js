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

beforeEach(() => {
  localStorage.removeItem(wardrobeKey);
  localStorage.removeItem(outfitSlotsKey);
});

test("themes are available for each character without assigning another person's costume", () => {
  for (const character of familyIds) {
    expect(themes).toHaveLength(18);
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
