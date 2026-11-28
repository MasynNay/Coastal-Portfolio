// Match authentic scans across publicly published card metadata sources.
// Only an exact name + collector number within the corresponding expansion is
// accepted; explicitly re-numbered subsets can match unique names instead.
const { execFileSync } = require("node:child_process");
const { readFileSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");
const root = join(__dirname, "../src/world");
const catalog = require(join(root, "OfficialCards.json"));
const archive = process.argv[2];
const groupFile = process.argv[3];
const overrides = require(join(root, "CardArtworkOverrides.json"));
const allPrimary = process.argv.includes("--all-primary");
if (!archive || !groupFile)
  throw new Error(
    "Usage: node scripts/RestoreCardArtwork.cjs <pokemon-tcg-data zip> <tcgcsv groups json>",
  );
const unzip = (path) =>
  JSON.parse(
    execFileSync("unzip", ["-p", archive, "pokemon-tcg-data-master/" + path], {
      maxBuffer: 32 * 1024 * 1024,
    }),
  );
const sourceSets = unzip("sets/en.json");
const groups = JSON.parse(readFileSync(groupFile)).results;
const normal = (value) =>
  String(value || "")
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
const nameKey = (value) =>
  normal(
    String(value)
      .replace(/^Unown\s+[A-Z]$/i, "Unown")
      .replace(/\s+LV\.X$/i, "")
      .replace(/\s+Star$/i, "")
      .replace(/\s+V$/i, "")
      .replace(/Pok[eé]dex\s*\(?HANDY909\)?/i, "Pokedex")
      .replace(/Impostor Professor Oak/i, "Imposter Professor Oak")
      .replace(/\s*(?:\([^)]*\)|\[[^\]]*\])\s*$/g, "")
      .replace(/\s+-\s+[A-Z]*\d+[A-Z]?(?:\/\d+)?$/i, "")
      .replace(/^Basic\s+(?=.+ Energy$)/i, ""),
  );
const numberKey = (value) => {
  const raw = String(value || "").split("/")[0];
  if (raw === "!" || raw === "?" || raw.toLowerCase() === "%3f")
    return raw === "!" ? "!" : "?";
  return normal(raw).replace(/^([a-z]*)0+(?=\d)/, "$1");
};
const archiveIds = {
  bog: "bp",
  hgssp: "hsp",
  cel25cc: "cel25c",
  exu: "ex10",
  "30th-c": "me55c",
  "swsh4.5sv": "swsh45sv",
  "swsh12.5gg": "swsh12pt5gg",
  "tk-ex-latia": "tk1a",
  "tk-ex-latio": "tk1b",
  "tk-ex-p": "tk2a",
  "tk-ex-m": "tk2b",
};
const groupIds = {
  "swsh4.5sv": 2781,
  "swsh12.5gg": 17689,
  "sm3.5": 2054,
  "sm7.5": 2295,
  mep: 24451,
  svp: 22872,
  smp: 1861,
  swshp: 2545,
  hgssp: 1453,
  bwp: 1407,
  xyp: 1451,
  sve: 24382,
  mee: 24461,
  det1: 2409,
  "tk-hs-r": 1540,
  "tk-hs-g": 1540,
  "tk-bw-z": 1538,
  "tk-bw-e": 1538,
  "tk-xy-sy": 1532,
  "tk-xy-n": 1532,
  "tk-xy-b": 1533,
  "tk-xy-w": 1533,
  "tk-xy-latio": 1536,
  "tk-xy-latia": 1536,
  "tk-xy-su": 1796,
  "tk-xy-p": 1796,
  "tk-sm-r": 2069,
  "tk-sm-l": 2069,
  "tk-dp-m": 1541,
  "tk-dp-l": 1541,
  "tk-ex-p": 1542,
  "tk-ex-m": 1542,
  "tk-ex-latio": 1543,
  "tk-ex-latia": 1543,
  "30th-c": 24837,
  cel25cc: 2931,
  exu: 1398,
  mfb: 23330,
  bog: 1455,
  xya: 1938,
  miscp: 2374,
  "ex5.5": 2214,
  "2011bw": 1401,
  "2012bw": 1427,
  "2014xy": 1692,
  "2015xy": 1694,
  "2016xy": 3087,
  "2017sm": 2148,
  "2018sm": 2364,
  "2019sm": 2555,
  "2021swsh": 2782,
  "2022swsh": 3150,
  "2023sv": 23306,
  "2024sv": 24163,
  swsh9tg: 3020,
  swsh10tg: 3068,
  swsh11tg: 3172,
  swsh12tg: 17674,
};
const renumbered = new Set(["cel25cc", "30th-c", "exu", "xya", "miscp", "mfb"]);
const fallback = {};
const files = new Map();
const products = new Map();
function candidates(cards, name, number, allowNameOnly = false) {
  const names = cards.filter((c) => nameKey(c.name) === nameKey(name));
  const exact = names.filter((c) => numberKey(c.number) === numberKey(number));
  if (exact.length === 1) return exact[0];
  if (exact.length > 1) {
    const plain = exact.filter((c) => !/[\[(]/.test(c.name));
    if (plain.length === 1) return plain[0];
  }
  return allowNameOnly && names.length === 1 ? names[0] : null;
}
function archived(s) {
  const source =
    sourceSets.find((x) => x.id === (archiveIds[s.id] || s.id)) ||
    sourceSets.find((x) => normal(x.name) === normal(s.name));
  if (!source) return [];
  if (!files.has(source.id))
    files.set(source.id, unzip("cards/en/" + source.id + ".json"));
  return files.get(source.id);
}
function marketplace(s) {
  const group =
    groups.find((g) => g.groupId === groupIds[s.id]) ||
    groups.find((g) => normal(g.name) === normal(s.name)) ||
    groups.find(
      (g) => normal(g.name.replace(/^\w+\d*:\s*/, "")) === normal(s.name),
    );
  if (!group) return [];
  if (!products.has(group.groupId)) {
    const data = JSON.parse(
      execFileSync(
        "curl",
        [
          "-fsSL",
          "--retry",
          "2",
          "--max-time",
          "40",
          `https://tcgcsv.com/tcgplayer/3/${group.groupId}/products`,
        ],
        { maxBuffer: 16 * 1024 * 1024 },
      ),
    );
    products.set(
      group.groupId,
      data.results
        .filter((p) => p.imageUrl)
        .map((p) => ({
          name: p.name,
          number: p.extendedData?.find((d) => d.name === "Number")?.value,
          small: p.imageUrl,
        })),
    );
  }
  return products.get(group.groupId);
}
let total = 0;
for (const s of catalog.sets) {
  const missing = s.cards.filter((c) => (allPrimary ? !!c[4] : !c[4]));
  if (!missing.length) continue;
  const cards = archived(s);
  for (const [id, number, name] of missing) {
    const card = candidates(cards, name, number, renumbered.has(s.id));
    if (card?.images?.small)
      fallback[id] = [
        card.images.small,
        card.images.large || card.images.small,
      ];
  }
  const unmatched = missing.filter((c) => !fallback[c[0]]);
  if (unmatched.length) {
    const listings = marketplace(s);
    for (const [id, number, name] of unmatched) {
      const card = candidates(listings, name, number, renumbered.has(s.id));
      if (card?.small)
        fallback[id] = [
          card.small,
          card.small.replace("_200w.jpg", "_400w.jpg"),
        ];
    }
  }
  const count = missing.filter((c) => fallback[c[0]]).length;
  total += count;
  console.log(`${s.name}: ${count}/${missing.length}`);
}
if (allPrimary) {
  // Keep a secondary provider available even for entries that already have
  // TCGdex artwork. Compact known URL stems instead of repeating hosts.
  const compact = Object.fromEntries(
    Object.entries(fallback).map(([id, [small, large]]) => {
      const archive = small.match(
        /^https:\/\/images\.pokemontcg\.io\/(.+)\.png$/,
      );
      const market = small.match(
        /^https:\/\/tcgplayer-cdn\.tcgplayer\.com\/product\/(\d+)_200w\.jpg$/,
      );
      return [
        id,
        archive && large === small.replace(/\.png$/, "_hires.png")
          ? `p:${archive[1]}`
          : market
            ? `t:${market[1]}`
            : [small, large],
      ];
    }),
  );
  writeFileSync(
    join(root, "CardScanAlternates.json"),
    JSON.stringify(compact) + "\n",
  );
  const missing = catalog.sets
    .flatMap((s) => s.cards)
    .filter((c) => c[4] && !fallback[c[0]]);
  console.log(
    `Added ${Object.keys(compact).length} secondary sources. ${missing.length} primary-only cards.`,
  );
  process.exit(0);
}
// These identified listings handle ambiguous deck variants, re-numbered
// subsets, and rarities not included in the other two sources.
for (const [id, record] of Object.entries(overrides)) {
  const item = typeof record === "number" ? { product: record } : record;
  const image =
    item.image ||
    `https://tcgplayer-cdn.tcgplayer.com/product/${item.product}_200w.jpg`;
  fallback[id] = [
    image,
    item.image || image.replace("_200w.jpg", "_400w.jpg"),
    ...(item.note ? [item.note] : []),
  ];
}
writeFileSync(
  join(root, "CardArtworkFallbacks.json"),
  JSON.stringify(fallback, null, 2) + "\n",
);
const missing = catalog.sets
  .flatMap((s) => s.cards)
  .filter((c) => !c[4] && !fallback[c[0]]);
console.log(
  `Restored ${Object.keys(fallback).length} scans; ${missing.length} unmatched.`,
);
if (missing.length) console.log(missing.map((c) => [c[0], c[2]]));
