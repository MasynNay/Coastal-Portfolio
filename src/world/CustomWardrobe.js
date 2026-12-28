import appearances from "./Appearances.json";
import { outfits } from "./Wardrobe";
import { cleanPatch, cleanColor as hex } from "./ClothingPatch";
import { fabrics } from "./Fabric";

export const wardrobeKey = "world-custom-wardrobe";
export const outfitSlotsKey = "world-custom-outfit-slots";
export const maxOutfitSlots = 8;
export const familyIds = appearances
  .filter((look) => look.default)
  .map((look) => look.character);
const item = (name, color, detail = "plain") => ({ name, color, detail });

// These are garment finishes for the illustrated base silhouettes. A single
// palette/scarf/hat choice is applied to every action, not a separate outfit
// PNG for each combination.
export const tops = {
  original: item("Original", null),
  air: item("Air Nomad · saffron", "#e69032", "trim"),
  martial: item("Martial Arts · orange", "#ef7029", "belt"),
  detective: item("Detective · ivory", "#eee9db"),
  hunter: item("Hunter · forest", "#4c9460", "trim"),
  trainer: item("Trainer · cobalt", "#3986b8", "panel"),
  tribute: item("Tribute · charcoal", "#505960"),
  fire: item("Fire Nation · scarlet", "#a53f35", "trim"),
  water: item("Water Tribe · indigo", "#395f9a", "trim"),
  wizard: item("Wizard · ink", "#4e477d", "trim"),
  coast: item("Coastal · teal", "#388f90", "stripe"),
  rose: item("Rose Petal", "#ab657d"),
  gold: item("Sunstone", "#c7a14f"),
  night: item("Night Watch", "#303a50"),
};
export const bottoms = {
  original: item("Original", null),
  denim: item("Blue Denim", "#45658b"),
  charcoal: item("Charcoal", "#42464d"),
  sand: item("Sand Chinos", "#b79a70"),
  olive: item("Olive Utility", "#68724b"),
  orange: item("Martial Arts · orange", "#e8762c", "trim"),
  ruby: item("Crimson", "#a84949"),
  indigo: item("Indigo", "#4a527c"),
  cream: item("Cream", "#dbcfb6"),
  teal: item("Sea Glass", "#438a85"),
  violet: item("Evening Violet", "#80608c"),
};
export const hats = {
  original: "Original / no extra hat",
  trainer: "Trainer Cap",
  beanie: "Knit Beanie",
  band: "Martial Headband",
  scout: "Adventure Cap",
  crown: "Little Gold Crown",
  wizard: "Wizard Hat",
  bucket: "Bucket Hat",
};
export const accessories = {
  none: "None",
  scarf: "Scout Scarf",
  sash: "Martial Arts Sash",
  glasses: "Round Glasses",
  pin: "Golden Mockingjay Pin",
  satchel: "Travel Satchel",
  pendant: "Blue Crystal Pendant",
  ribbon: "Silk Ribbon",
  badge: "Trainer Badge",
};
export const hairColors = {
  original: item("Natural Color", null),
  midnight: item("Midnight", "#313039"),
  chestnut: item("Chestnut", "#7b4a2d"),
  golden: item("Golden", "#c6a15d"),
  auburn: item("Auburn", "#934b36"),
  seafoam: item("Seafoam", "#47a69b"),
  lavender: item("Lavender", "#9275ba"),
  coral: item("Coral", "#d66462"),
  silver: item("Silver", "#a8aeb8"),
};
export const hairstyles = {
  original: "Original Style",
  swept: "Side-Swept",
  spiky: "Tousled Spikes",
  halfUp: "Half-Up Bun",
  twinBuns: "Double Buns",
  clip: "Side Clip",
  ribbon: "Ribbon Tie",
};
export const topStyles = {
  classic: { name: "Classic", detail: "plain" },
  hoodie: { name: "Hoodie", detail: "panel" },
  jacket: { name: "Jacket", detail: "trim" },
  tunic: { name: "Tunic", detail: "stripe" },
  cropped: { name: "Cropped", detail: "plain" },
};
export const bottomStyles = {
  original: { name: "Classic", detail: "plain" },
  trousers: { name: "Trousers", detail: "plain" },
  shorts: { name: "Shorts", detail: "trim" },
  skirt: { name: "Skirt", detail: "stripe" },
  utility: { name: "Utility", detail: "panel" },
};
export const patterns = {
  solid: "Solid",
  stripe: "Stripe",
  checker: "Checker",
  twoTone: "Two-tone",
  plaid: "Plaid",
  dots: "Polka dots",
  chevron: "Chevron",
  pinstripe: "Pinstripe",
  argyle: "Argyle",
  tide: "Tidal waves",
};
export const sleeveStyles = {
  short: "Short sleeves",
  long: "Long sleeves",
  rolled: "Rolled sleeves",
};
export const collarStyles = {
  round: "Round collar",
  vNeck: "V-neck",
  high: "High collar",
};
export const motifs = {
  none: "No motif",
  wave: "Ocean wave",
  star: "Four-point star",
  leaf: "Leaf mark",
  moon: "Moon mark",
};
export const stylesFor = (character) =>
  ["mi-shell", "ezra", "fallyn"].includes(character)
    ? ["original", "swept", "halfUp", "twinBuns", "clip", "ribbon"]
    : ["original", "swept", "spiky", "clip"];
export const defaultLook = {
  base: null,
  top: "original",
  bottom: "original",
  hat: "original",
  accessory: "none",
  hair: "original",
  hairColor: "original",
  topStyle: "classic",
  bottomStyle: "original",
  pattern: "solid",
  topFabric: "original",
  bottomFabric: "original",
  sleeves: "short",
  collar: "round",
  motif: "none",
  patch: cleanPatch(),
  hatColor: null,
  accessoryColor: null,
  customTopColor: null,
  customBottomColor: null,
  accentColor: "#c7a14f",
  enabled: true,
};
export const themes = [
  {
    name: "Breakwater",
    inspiration: "North pier",
    top: "night",
    bottom: "sand",
    topStyle: "jacket",
    topFabric: "cord",
    pattern: "pinstripe",
    accentColor: "#85bdc1",
    hat: "beanie",
    hatColor: "#d99a4e",
    accessory: "satchel",
  },
  {
    name: "Peach Sorbet",
    inspiration: "Boardwalk",
    top: "rose",
    bottom: "cream",
    customTopColor: "#e79373",
    bottomStyle: "shorts",
    sleeves: "rolled",
    motif: "star",
    accentColor: "#fff4bb",
    hat: "bucket",
    hatColor: "#a7c9ab",
  },
  {
    name: "High Tide",
    inspiration: "Surf club",
    top: "coast",
    bottom: "denim",
    topStyle: "hoodie",
    pattern: "tide",
    accentColor: "#b2ebd3",
    bottomFabric: "twill",
    hat: "scout",
    hatColor: "#286281",
  },
  {
    name: "Berry Patch",
    inspiration: "Flower market",
    top: "detective",
    bottom: "violet",
    pattern: "argyle",
    topFabric: "knit",
    accentColor: "#a74c6a",
    bottomStyle: "skirt",
    accessory: "ribbon",
    accessoryColor: "#dc5183",
  },
  {
    name: "Cedar Trail",
    inspiration: "Pine grove",
    top: "hunter",
    bottom: "olive",
    topFabric: "quilt",
    bottomStyle: "utility",
    sleeves: "long",
    accessory: "scarf",
    accessoryColor: "#f5824e",
    hat: "beanie",
  },
  {
    name: "Stargazer",
    inspiration: "Night beach",
    top: "wizard",
    bottom: "charcoal",
    topStyle: "tunic",
    topFabric: "herringbone",
    bottomFabric: "cord",
    motif: "moon",
    accentColor: "#f4d891",
    accessory: "pendant",
  },
  {
    name: "Orange Martial Artist",
    inspiration: "Dragon Ball Z",
    top: "martial",
    bottom: "orange",
    accessory: "sash",
    hair: "spiky",
  },
  {
    name: "Midnight Detective",
    inspiration: "Death Note",
    top: "detective",
    bottom: "denim",
    hairColor: "midnight",
  },
  {
    name: "Green Hunter",
    inspiration: "Hunter × Hunter",
    top: "hunter",
    bottom: "sand",
    accessory: "badge",
  },
  {
    name: "Air Nomad",
    inspiration: "Avatar",
    top: "air",
    bottom: "orange",
    accessory: "sash",
  },
  {
    name: "Fire Nation",
    inspiration: "Avatar",
    top: "fire",
    bottom: "charcoal",
    accessory: "pin",
  },
  {
    name: "Water Tribe",
    inspiration: "Avatar",
    top: "water",
    bottom: "cream",
    accessory: "pendant",
  },
  {
    name: "League Trainer",
    inspiration: "Pokémon",
    top: "trainer",
    bottom: "denim",
    hat: "trainer",
    accessory: "badge",
  },
  {
    name: "Panem Scout",
    inspiration: "Dystopian",
    top: "tribute",
    bottom: "olive",
    accessory: "pin",
  },
  {
    name: "Moonlight Wizard",
    inspiration: "Wizarding world",
    top: "wizard",
    bottom: "charcoal",
    hat: "wizard",
    accessory: "pendant",
  },
  {
    name: "Coastal Adventurer",
    inspiration: "Windfall",
    top: "coast",
    bottom: "sand",
    hat: "scout",
    accessory: "satchel",
  },
  {
    name: "Royal Tide",
    inspiration: "Ocean mythology",
    top: "water",
    bottom: "teal",
    hat: "crown",
    accessory: "pendant",
  },
  {
    name: "Garden Explorer",
    inspiration: "Everyday",
    top: "rose",
    bottom: "cream",
    hat: "bucket",
    accessory: "scarf",
  },
  {
    name: "Earth Kingdom",
    inspiration: "Avatar",
    top: "hunter",
    bottom: "olive",
    hat: "band",
    accessory: "sash",
  },
  {
    name: "Electric Trainer",
    inspiration: "Pokémon",
    top: "gold",
    bottom: "charcoal",
    hat: "beanie",
    accessory: "badge",
  },
  {
    name: "Shadow Student",
    inspiration: "Death Note",
    top: "night",
    bottom: "charcoal",
    hairColor: "midnight",
    accessory: "glasses",
  },
  {
    name: "District Twelve",
    inspiration: "Dystopian",
    top: "tribute",
    bottom: "sand",
    accessory: "satchel",
  },
  {
    name: "Star Voyager",
    inspiration: "Science fiction",
    top: "night",
    bottom: "indigo",
    accessory: "pendant",
  },
  {
    name: "Silver Hunter",
    inspiration: "Hunter × Hunter",
    top: "detective",
    bottom: "violet",
    hairColor: "silver",
  },
];
export function baseOptions(character) {
  return [
    { id: null, name: "Everyday" },
    ...outfits.filter(
      (look) =>
        look.character === character &&
        !["everyday"].includes(look.id) &&
        look.available !== false,
    ),
  ];
}
const valid = (options, value, fallback) =>
  typeof value === "string" && Object.hasOwn(options, value) ? value : fallback;
const slotName = (value) => {
  const name = (typeof value === "string" ? value : "")
    .replace(/\s+/g, " ")
    .trim();
  return (name || "My Outfit").slice(0, 32);
};
export function cleanLook(character, value = {}) {
  const look = value && typeof value === "object" ? value : {};
  return {
    base: baseOptions(character).some((entry) => entry.id === look.base)
      ? look.base
      : null,
    top: valid(tops, look.top, "original"),
    bottom: valid(bottoms, look.bottom, "original"),
    hat: valid(hats, look.hat, "original"),
    accessory: valid(accessories, look.accessory, "none"),
    hair: stylesFor(character).includes(look.hair) ? look.hair : "original",
    hairColor: valid(hairColors, look.hairColor, "original"),
    topStyle: valid(topStyles, look.topStyle, "classic"),
    bottomStyle: valid(bottomStyles, look.bottomStyle, "original"),
    pattern: valid(patterns, look.pattern, "solid"),
    topFabric: valid(fabrics, look.topFabric, "original"),
    bottomFabric: valid(fabrics, look.bottomFabric, "original"),
    sleeves: valid(sleeveStyles, look.sleeves, "short"),
    collar: valid(collarStyles, look.collar, "round"),
    motif: valid(motifs, look.motif, "none"),
    patch: cleanPatch(look.patch),
    hatColor: hex(look.hatColor),
    accessoryColor: hex(look.accessoryColor),
    customTopColor: hex(look.customTopColor),
    customBottomColor: hex(look.customBottomColor),
    accentColor: hex(look.accentColor, defaultLook.accentColor),
    enabled: look.enabled !== false,
  };
}
export function cleanWardrobes(value) {
  if (!value || typeof value !== "object") return {};
  return Object.fromEntries(
    familyIds
      .filter((id) => value[id] && typeof value[id] === "object")
      .map((id) => [id, cleanLook(id, value[id])]),
  );
}
export function readWardrobes() {
  try {
    return cleanWardrobes(JSON.parse(localStorage.getItem(wardrobeKey)));
  } catch {
    return {};
  }
}
export function saveWardrobes(value, onError) {
  const cleaned = cleanWardrobes(value);
  try {
    localStorage.setItem(wardrobeKey, JSON.stringify(cleaned));
  } catch {
    onError?.();
  }
  return cleaned;
}
function cleanSlot(character, slot, index, used) {
  if (!slot || typeof slot !== "object" || Array.isArray(slot)) return null;
  let id = slot.id;
  if (
    typeof id !== "string" ||
    !/^[a-z0-9_-]{1,48}$/i.test(id) ||
    used.has(id)
  ) {
    id = "slot-" + (index + 1);
    while (used.has(id)) id += "_";
  }
  used.add(id);
  return {
    id,
    name: slotName(slot.name),
    look: cleanLook(character, slot.look || slot),
  };
}
export function cleanOutfitSlots(value) {
  if (!value || typeof value !== "object") return {};
  return Object.fromEntries(
    familyIds
      .filter((id) => Array.isArray(value[id]))
      .map((id) => {
        const used = new Set();
        return [
          id,
          value[id]
            .slice(0, maxOutfitSlots)
            .map((slot, index) => cleanSlot(id, slot, index, used))
            .filter(Boolean),
        ];
      }),
  );
}
export function readOutfitSlots(strict = false) {
  try {
    const raw = localStorage.getItem(outfitSlotsKey);
    if (raw === null) return {};
    const value = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value))
      throw Error();
    return cleanOutfitSlots(value);
  } catch {
    if (strict)
      throw Error("Couldn’t read your saved looks. No changes were made.");
    return {};
  }
}
export function saveOutfitSlots(value) {
  const cleaned = cleanOutfitSlots(value);
  try {
    localStorage.setItem(outfitSlotsKey, JSON.stringify(cleaned));
  } catch {
    throw Error(
      "Couldn’t save changes. Check this browser’s storage and try again.",
    );
  }
  return cleaned;
}
export function upsertOutfitSlot(character, name, look, existingId = null) {
  if (!familyIds.includes(character)) return readOutfitSlots();
  const all = readOutfitSlots(true);
  const slots = Array.isArray(all[character]) ? [...all[character]] : [];
  if (existingId && !slots.some((slot) => slot.id === existingId))
    throw Error(
      "This look was removed. Reopen the wardrobe to refresh your list.",
    );
  if (!existingId && slots.length >= maxOutfitSlots)
    throw Error(
      "All eight slots are full. Update or delete a saved look first.",
    );
  const id =
    existingId ||
    `slot-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const next = {
    id,
    name: slotName(name),
    look: cleanLook(character, { ...look, enabled: true }),
  };
  const index = slots.findIndex((slot) => slot.id === id);
  if (index >= 0) slots[index] = next;
  else slots.unshift(next);
  return saveOutfitSlots({
    ...all,
    [character]: slots,
  });
}
export function deleteOutfitSlot(character, id) {
  const all = readOutfitSlots(true);
  return saveOutfitSlots({
    ...all,
    [character]: (all[character] || []).filter((slot) => slot.id !== id),
  });
}
export function randomLook(character) {
  const pick = (values) => values[Math.floor(Math.random() * values.length)];
  return cleanLook(character, {
    ...defaultLook,
    top: pick(Object.keys(tops).filter((id) => id !== "original")),
    bottom: pick(Object.keys(bottoms).filter((id) => id !== "original")),
    hat: pick(Object.keys(hats)),
    accessory: pick(Object.keys(accessories)),
    hair: pick(stylesFor(character)),
    hairColor: pick(Object.keys(hairColors)),
    topStyle: pick(Object.keys(topStyles)),
    bottomStyle: pick(Object.keys(bottomStyles)),
    pattern: pick(Object.keys(patterns)),
    topFabric: pick(Object.keys(fabrics)),
    bottomFabric: pick(Object.keys(fabrics)),
    sleeves: pick(Object.keys(sleeveStyles)),
    collar: pick(Object.keys(collarStyles)),
    motif: pick(Object.keys(motifs)),
  });
}
export function presetLook(character, theme) {
  const { name, inspiration, ...choices } = theme;
  const signatureBase = {
    "Air Nomad": "home",
    "League Trainer": "portfolio",
    "Panem Scout": "panem",
    "Moonlight Wizard": "resume",
    "Coastal Adventurer": "lodge",
    "Royal Tide": "contact",
  }[name];
  // Where Masyn already owns a complete illustrated themed costume, start
  // with that drawing instead of recoloring a hoodie to approximate it.
  if (character === "masyn" && signatureBase)
    return cleanLook(character, { ...defaultLook, base: signatureBase });
  return cleanLook(character, { ...defaultLook, ...choices });
}
const sortedLooks = [...appearances].sort(
  (a, b) => b.asset.length - a.asset.length,
);
export function wardrobeOwner(asset) {
  return sortedLooks.find(
    (look) => asset === look.asset || asset?.startsWith(look.asset + "-"),
  )?.character;
}
export function customLookForAsset(asset, looks) {
  const owner = wardrobeOwner(asset);
  const look = looks?.[owner];
  return look?.enabled ? look : null;
}
