import {
  packs,
  openPack,
  cardArt,
  cardArtSources,
  alternateScan,
  cardCatalog,
  checklistProgress,
} from "./CardCatalog";
import {
  collectPack,
  PACK_LIMIT,
  readCardCollection,
  ripOwnedPack,
  ripOwnedPacks,
  revealCard,
  nextCard,
  finishPack,
} from "./CardCollection";
import { tearDistance } from "./TearPack";
import { createNoFace, readGold } from "./NoFace";
import { createPlayground, equipmentPoint, seesawSeat } from "./Playground";
import { townProps, townDecor, mailboxes, buildings } from "./TownLayout";
import { scheduleFlip, flipDuration } from "./TrampolineMotion";

beforeEach(() => localStorage.clear());
test("every indexed card has artwork at both thumbnail and inspection size", () => {
  expect(cardCatalog).toHaveLength(21432);
  expect(
    cardCatalog.filter((c) => !cardArt(c) || !cardArt(c, true)),
  ).toHaveLength(0);
  expect(
    cardCatalog.filter(
      (c) => cardArt(c)?.includes("assets.tcgdex.net") && !alternateScan(c.id),
    ),
  ).toHaveLength(0);
  for (const id of [
    "swsh4.5sv-SV001",
    "swsh12.5gg-GG01",
    "sm3.5-1",
    "mep-Museum",
    "sve-001",
    "det1-25",
  ]) {
    const card = cardCatalog.find((c) => c.id === id);
    expect(
      cardArtSources(card).every((url) => url.startsWith("https://")),
    ).toBe(true);
    expect(cardArt(card, true)).toBeTruthy();
  }
});
test("every pack gives five distinct Pokémon across thousands of rolls, including shiny and rare variants", () => {
  let seed = 27;
  const random = () =>
    (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  let shiny = 0;
  const found = new Set();
  for (const pack of packs) {
    for (let i = 0; i < (pack.cards.length > 20 ? 20 : 1); i++) {
      const cards = openPack(pack, random);
      expect(cards).toHaveLength(5);
      expect(new Set(cards.map((c) => c.id)).size).toBe(
        Math.min(5, pack.cards.length),
      );
      for (const c of cards) {
        expect(pack.ids).toContain(c.id);
        expect(c.name).toBeTruthy();
        found.add(c.id);
        if (c.variant === "Shiny") {
          shiny++;
        }
      }
    }
  }
  expect(cardArt({ id: 25, variant: "Shiny" }, true)).toContain(
    "official-artwork/shiny/",
  );
  expect(shiny).toBeGreaterThan(20);
  expect(packs.length).toBeGreaterThan(190);
  expect(cardCatalog.length).toBeGreaterThan(21000);
  expect(found.size).toBeGreaterThan(1000);
});
test("checklist counts distinct printings, preserves chase labels and uses complete card scans", () => {
  const sir = cardCatalog.find((c) => c.tier === "SIR"),
    vmax = cardCatalog.find((c) => c.tier === "VMAX");
  expect(cardArt(sir, true)).toContain("/high.webp");
  expect(vmax.name).toContain("VMAX");
  expect(cardCatalog.some((c) => c.tier === "EX")).toBe(true);
  const album = {
    a: { ...sir, quantity: 8 },
    b: { ...sir, variant: "Reverse Holo", quantity: 2 },
    c: { ...vmax, quantity: 1 },
  };
  expect(checklistProgress(album)).toEqual({
    found: 2,
    total: cardCatalog.length,
    missing: cardCatalog.length - 2,
  });
  expect(checklistProgress(album, sir.setId).found).toBe(1);
});
test("ten-pack reveal is a single durable transaction", () => {
  expect(collectPack("kanto", 10)).toBe(true);
  expect(ripOwnedPacks("kanto", 10, () => 0.5).cards).toHaveLength(50);
  const saved = readCardCollection();
  expect(saved.packs.kanto).toBe(0);
  expect(saved.pending.cards).toHaveLength(50);
  expect(saved.pending.quick).toBe(true);
  expect(Object.values(saved.cards).reduce((n, c) => n + c.quantity, 0)).toBe(
    50,
  );
  expect(ripOwnedPacks("kanto", 10)).toBeNull();
  finishPack();
  expect(readCardCollection().pending).toBeNull();
});
test(
  "pack collection can exceed the old 99-pack ceiling and ten-pack grants never partially apply",
  () => {
    localStorage.setItem(
      "island-card-collection-v2",
      JSON.stringify({
        version: 2,
        packs: { kanto: 99 },
        cards: {},
        pending: null,
      }),
    );
    expect(collectPack("kanto", 10)).toBe(true);
    expect(readCardCollection().packs.kanto).toBe(109);
  
    localStorage.setItem(
      "island-card-collection-v2",
      JSON.stringify({
        version: 2,
        packs: { kanto: PACK_LIMIT - 5 },
        cards: {},
        pending: null,
      }),
    );
    expect(collectPack("kanto", 10)).toBe(false);
    expect(readCardCollection().packs.kanto).toBe(PACK_LIMIT - 5);
    expect(collectPack("kanto", 5)).toBe(true);
    expect(readCardCollection().packs.kanto).toBe(PACK_LIMIT);
      expect(collectPack("kanto")).toBe(false);
  },
);

test("dispensed packs persist unopened; one tear consumes one pack and awards exactly five cards", () => {
  expect(ripOwnedPack("kanto")).toBeNull();
  expect(collectPack("kanto")).toBe(true);
  expect(collectPack("kanto")).toBe(true);
  expect(readCardCollection().packs.kanto).toBe(2);
  expect(Object.keys(readCardCollection().cards)).toHaveLength(0);
  const first = ripOwnedPack("kanto", () => 0.5);
  expect(first.cards).toHaveLength(5);
  expect(readCardCollection().packs.kanto).toBe(1);
  expect(ripOwnedPack("kanto")).toBeNull();
  expect(
    Object.values(readCardCollection().cards).reduce(
      (n, c) => n + c.quantity,
      0,
    ),
  ).toBe(5);
  revealCard();
  nextCard();
  expect(readCardCollection().pending.index).toBe(1);
  finishPack();
  expect(readCardCollection().pending).toBeNull();
  ripOwnedPack("kanto", () => 0.5);
  expect(
    Object.values(readCardCollection().cards).reduce(
      (n, c) => n + c.quantity,
      0,
    ),
  ).toBe(10);
  expect(Object.keys(readCardCollection().cards)).toHaveLength(5);
});
test("earlier cards migrate and invalid saved reveal indexes cannot break the album", () => {
  localStorage.setItem(
    "island-card-packs-v1",
    JSON.stringify({
      old: {
        id: 39,
        name: "Jigglypuff",
        rarity: "Common",
        pack: "Kanto Origins",
        quantity: 2,
      },
    }),
  );
  expect(Object.values(readCardCollection().cards)[0]).toMatchObject({
    id: 39,
    quantity: 2,
    variant: "Regular",
  });
  localStorage.setItem(
    "island-card-collection-v2",
    JSON.stringify({
      version: 2,
      cards: {},
      pending: { index: 77, cards: Array(5).fill({ id: 25 }) },
    }),
  );
  expect(readCardCollection().pending).toBeNull();
});
test("tearing needs a cross-seal drag and can continue after a partial tear", () => {
  expect(tearDistance(10, 10, 200)).toBe(0);
  expect(tearDistance(10, 60, 200)).toBeGreaterThan(0.3);
  expect(tearDistance(10, 60, 200, 0.7)).toBe(1);
  expect(tearDistance(180, 0, 200)).toBe(1);
});
test("No-Face's gold is awarded once per completed offering and never by a canceled greeting", () => {
  const gift = createNoFace(),
    origin = { x: 26, z: 12 };
  expect(gift.start(origin, 0)).toBe(true);
  expect(gift.update(2000).reward).toBe(0);
  expect(gift.snapshot(2000).x).toBeGreaterThan(27);
  expect(readGold()).toBe(0);
  expect(gift.update(3300).reward).toBe(5);
  expect(gift.update(3400).reward).toBe(0);
  expect(readGold()).toBe(5);
  expect(gift.update(5400).done).toBe(true);
  expect(gift.stop()).toEqual(origin);
  gift.start(origin, 6000);
  gift.stop();
  expect(readGold()).toBe(5);
});
test("the slide follows its ladder and chute without a second elevation, and seesaw riders face one another", () => {
  const slide = townProps.find((p) => p.id === "playhouse"),
    ride = createPlayground();
  ride.start(slide, { x: 18, z: 0 }, null, 0);
  for (let t = 800; t < 4900; t += 100) {
    const p = ride.snapshot(t).player;
    expect(p.lift).toBe(0);
    expect(p.z).toBeGreaterThanOrEqual(equipmentPoint(slide, 0, 0.5).z - 0.01);
  }
  const sliding = Array.from({ length: 80 }, (_, i) =>
    ride.snapshot(i * 100),
  ).find((p) => p.player.stage === "sliding");
  expect(sliding.player.anchor).toBe("hips");
  const seesaw = townProps.find((p) => p.id === "seesaw"),
    play = createPlayground();
  play.start(seesaw, { x: 18, z: 5 }, { id: "ezra" }, 0);
  const s = play.snapshot(2500);
  expect(s.player.direction).toBe(2);
  expect(s.guest.direction).toBe(6);
  expect(s.player.x).toBeCloseTo(seesawSeat(seesaw, -1, s.tilt).x);
  expect(s.guest.z).toBeCloseTo(seesawSeat(seesaw, 1, s.tilt).z);
});
test("the requested garden placements stay distinct and the unused western bench is gone", () => {
  expect(townProps.some((p) => p.id === "balance-trail")).toBe(false);
  expect(townProps.some((p) => p.id === "roundabout")).toBe(true);
  expect(townDecor.some(([id, x]) => id === "harbor-bench" && x < 0)).toBe(
    false,
  );
  const home = buildings.find((b) => b.id === "skills"),
    box = mailboxes.find((b) => b.home === "skills");
  expect(box.z - home.z).toBeLessThan(4);
});

test("the net has distinct grip/pull and summit phases; the trampoline lifts a full-size rider", () => {
  const dome = townProps.find((p) => p.id === "climbing-dome"),
    trampoline = townProps.find((p) => p.id === "trampoline"),
    play = createPlayground();
  play.start(dome, { x: dome.x, z: dome.z + 1 }, null, 0);
  const climbing = play.snapshot(2400),
    top = play.snapshot(6000);
  expect(climbing.player.climbing).toBe(true);
  expect(climbing.player.moving).toBe(false);
  expect(top.player.celebrating).toBe(true);
  expect(top.player.moving).toBe(false);
  expect(top.player.z).toBeLessThan(climbing.player.z);
  play.stop();
  play.start(trampoline, { x: trampoline.x - 2, z: trampoline.z + 1 }, null, 0);
  expect(play.snapshot(1800).player.stage).toBe("bouncing");
  expect(play.snapshot(1800).player.crouch).toBe(false);
  expect(play.snapshot(1800).player.lift).toBeGreaterThan(0);
  expect(play.snapshot(60000).done).toBe(false);
  expect(play.trick(60000, () => 0)).toBe(true);
  const start = scheduleFlip(60000, null, () => 0).at;
  expect(
    play.snapshot(start + flipDuration * 0.55).player.rotation,
  ).toBeLessThan(-2);
  expect(play.trick(start + flipDuration * 0.55)).toBe(false);
  expect(play.trick(start + flipDuration, () => 0.99)).toBe(true);
  expect(play.snapshot(start + flipDuration * 1.5).player.trickKind).toBe(
    "full",
  );
});
