import {
  cleanLook,
  defaultLook,
  randomLook,
  upsertOutfitSlot,
  readOutfitSlots,
} from "./CustomWardrobe";
import { shufflePieces } from "./GarmentRack";
import { paintAccessories } from "./WardrobeAccessories";

test("locking an outfit category preserves its cut, colors and fabrics when shuffled", () => {
  const look = cleanLook("masyn", {
    ...defaultLook,
    base: "home",
    top: "rose",
    topFabric: "knit",
    sleeves: "rolled",
    customTopColor: "#a44daa",
    hat: "beanie",
    hatColor: "#7040df",
    accessory: "satchel",
    accessoryColor: "#e5ba6d",
  });
  const source = {
    ...randomLook("masyn"),
    top: "gold",
    bottom: "denim",
    hat: "crown",
  };
  const next = shufflePieces(look, source, ["Tops", "Gear"]);
  expect(next).toMatchObject({
    base: "home",
    top: "rose",
    topFabric: "knit",
    sleeves: "rolled",
    bottom: "denim",
    customTopColor: "#a44daa",
    hat: "beanie",
    hatColor: "#7040df",
    accessory: "satchel",
    accessoryColor: "#e5ba6d",
    patch: look.patch,
  });
  expect(source.hat).toBe("crown");
});
test("the new dye and pattern choices survive a closet round trip and reject malformed values", () => {
  localStorage.clear();
  const look = cleanLook("masyn", {
    pattern: "argyle",
    hat: "beanie",
    hatColor: "#343232",
    accessory: "scarf",
    accessoryColor: "#77acb9",
  });
  upsertOutfitSlot("masyn", "Morning walk", look);
  expect(readOutfitSlots().masyn[0].look).toEqual(look);
  expect(
    cleanLook("masyn", { hatColor: "no", accessoryColor: 12 }),
  ).toMatchObject({ hatColor: null, accessoryColor: null });
});
test("hat and scarf dyes independently change pixels without changing the silhouette", () => {
  const render = (extra = {}) => {
    const pixels = new Uint8ClampedArray(128 * 150 * 4);
    paintAccessories(
      pixels,
      { cw: 128, ch: 150, bodyHeight: 96, idleFrame: 0 },
      { ...defaultLook, hat: "beanie", accessory: "scarf", ...extra },
      { x: 64, y: 27 },
      64,
      { column: 0 },
      0,
      "masyn",
    );
    return pixels;
  };
  const base = render(),
    hat = render({ hatColor: "#00ff00" }),
    scarf = render({ accessoryColor: "#ff4400" });
  const diff = (a, b) => a.reduce((n, v, i) => n + (v !== b[i] ? 1 : 0), 0);
  const mid = 128 * 4 * 56;
  expect(diff(base.slice(0, mid), hat.slice(0, mid))).toBeGreaterThan(50);
  expect(diff(base.slice(mid), hat.slice(mid))).toBe(0);
  expect(diff(base.slice(0, mid), scarf.slice(0, mid))).toBe(0);
  expect(diff(base.slice(mid), scarf.slice(mid))).toBeGreaterThan(50);
  expect(
    hat.every((v, i) => i % 4 !== 3 || (v === base[i] && v === scarf[i])),
  ).toBe(true);
});
