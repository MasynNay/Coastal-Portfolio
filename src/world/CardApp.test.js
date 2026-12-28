import { act } from "react";
import { createRoot } from "react-dom/client";
import CardPacks, { CardCollection, PokemonCard } from "./CardPacks";
import { cardsById, cardArtSources, packs } from "./CardCatalog";
import {
  collectPack,
  ripOwnedPack,
  readCardCollection,
} from "./CardCollection";
import { useCardSwipe } from "./CardApp";
let host, root;
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  delete global.IS_REACT_ACT_ENVIRONMENT;
});
const button = (name) =>
  [...host.querySelectorAll("button")].find((b) =>
    b.textContent.includes(name),
  );
test("shop presents six selectable slots and sends collected packs to the bag", () => {
  const navigate = jest.fn();
  act(() => root.render(<CardPacks onInventory={navigate} />));
  expect(host.querySelectorAll(".vend-slot .booster-art")).toHaveLength(6);
  const shop = host.querySelector(".card-shop-feature");
  shop.setPointerCapture = jest.fn();
  const collect = button("Collect Pack");
  const press = new Event("pointerdown", { bubbles: true });
  Object.assign(press, { button: 0, pointerId: 1, clientX: 80, clientY: 240 });
  act(() => collect.dispatchEvent(press));
  expect(shop.setPointerCapture).not.toHaveBeenCalled();
  act(() => collect.click());
  expect(readCardCollection().packs.kanto).toBe(1);
  act(() => host.querySelector(".card-app-nav button:last-child").click());
  expect(navigate).toHaveBeenCalledWith("album");
  act(() => host.querySelector('[aria-label="Next collection"]').click());
  expect(host.querySelector(".card-shop-details h3").textContent).toBe(
    "Evolving Skies",
  );
});
test("card viewer retries another provider or resolution instead of immediately showing a blank card", () => {
  const card = cardsById["sv03.5-001"];
  const sources = cardArtSources(card, true);
  act(() => root.render(<PokemonCard card={card} large />));
  expect(host.querySelector(".tcg-card-face img").src).toBe(sources[0]);
  for (const url of sources.slice(1)) {
    const image = host.querySelector(".tcg-card-face img");
    act(() => image.dispatchEvent(new Event("error")));
    expect(host.querySelector(".tcg-card-face img").src).toBe(url);
  }
  act(() =>
    host.querySelector(".tcg-card-face img").dispatchEvent(new Event("error")),
  );
  expect(host.querySelector(".card-art-unavailable").textContent).toContain(
    card.name,
  );
  act(() =>
    root.render(<PokemonCard card={cardsById["swsh4.5sv-SV001"]} large />),
  );
  expect(host.querySelector(".tcg-card-face img").src).toContain("swsh45sv");
});
test("navigation preserves an unfinished pack and Resume continues the same saved card", () => {
  collectPack("kanto");
  ripOwnedPack("kanto", () => 0.3);
  const original = readCardCollection().pending.cards.map((c) => c.id);
  act(() =>
    root.render(<CardCollection onBack={() => {}} onShop={() => {}} />),
  );
  act(() => host.querySelector(".card-app-nav button:last-child").click());
  expect(host.querySelector(".card-album")).not.toBeNull();
  act(() => host.querySelector(".card-app-nav button:nth-child(2)").click());
  expect(button("Resume Open Pack")).toBeDefined();
  act(() => button("Resume Open Pack").click());
  act(() => button("Reveal Card").click());
  expect(readCardCollection().pending.flipped).toBe(true);
  expect(readCardCollection().pending.cards.map((c) => c.id)).toEqual(original);
  expect(
    Object.values(readCardCollection().cards).reduce(
      (n, c) => n + c.quantity,
      0,
    ),
  ).toBe(5);
});
test("a partial tear leaves the pack sealed and completing that gesture awards five cards once", () => {
  collectPack("kanto");
  act(() =>
    root.render(<CardCollection onBack={() => {}} onShop={() => {}} />),
  );
  act(() => button("Open Pack ·").click());
  const seal = host.querySelector('[role="slider"]');
  seal.getBoundingClientRect = () => ({ left: 80, width: 200 });
  const pointer = (type, clientX) => {
    const event = new Event(type, { bubbles: true });
    Object.assign(event, { button: 0, pointerId: 1, clientX });
    seal.dispatchEvent(event);
  };
  act(() => {
    pointer("pointerdown", 80);
    pointer("pointermove", 160);
    pointer("pointerup", 160);
  });
  expect(seal.getAttribute("aria-valuenow")).toBe("40");
  expect(readCardCollection().packs.kanto).toBe(1);
  act(() => {
    pointer("pointerdown", 160);
    pointer("pointermove", 280);
    pointer("pointermove", 290);
    pointer("pointerup", 290);
  });
  const saved = readCardCollection();
  expect(saved.packs.kanto).toBe(0);
  expect(saved.pending.cards).toHaveLength(5);
  expect(
    Object.values(saved.cards).reduce((sum, card) => sum + card.quantity, 0),
  ).toBe(5);
});
test("horizontal swipes advance once, vertical drags and taps do not", () => {
  const swipe = jest.fn(),
    click = jest.fn();
  function Surface() {
    const handlers = useCardSwipe(swipe);
    return (
      <button {...handlers} onClick={click}>
        Card
      </button>
    );
  }
  act(() => root.render(<Surface />));
  const node = host.querySelector("button");
  function pointer(type, x, y) {
    const e = new Event(type, { bubbles: true });
    Object.assign(e, { button: 0, clientX: x, clientY: y });
    node.dispatchEvent(e);
  }
  act(() => {
    pointer("pointerdown", 200, 100);
    pointer("pointerup", 100, 105);
    node.click();
  });
  expect(swipe).toHaveBeenCalledWith(1);
  expect(click).not.toHaveBeenCalled();
  act(() => {
    pointer("pointerdown", 200, 100);
    pointer("pointerup", 190, 200);
  });
  expect(swipe).toHaveBeenCalledTimes(1);
  act(() => {
    pointer("pointerdown", 200, 100);
    pointer("pointerup", 200, 100);
    node.click();
  });
  expect(click).toHaveBeenCalledTimes(1);
});
test("a selected vending slot delivers the right set and opens only the dispensed pack", () => {
  const navigate = jest.fn();
  act(() => root.render(<CardPacks onInventory={navigate} />));
  act(() => host.querySelector('[aria-label="Next shelf"]').click());
  act(() => host.querySelectorAll(".vend-slot")[4].click());
  const chosen = packs[10];
  expect(host.querySelector(".card-shop-details h3").textContent).toBe(
    chosen.name,
  );
  act(() => button("Collect 10 Packs").click());
  expect(readCardCollection().packs[chosen.id]).toBe(10);
  act(() => button("Tear one now").click());
  expect(navigate).toHaveBeenCalledWith("packs", chosen.id);
  act(() => root.render(<CardCollection initialPack={chosen.id} />));
  const slider = host.querySelector('[role="slider"]');
  expect(slider.getAttribute("aria-label")).toContain(chosen.name);
  act(() => {
    for (let i = 0; i < 12; i++)
      slider.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
      );
  });
  expect(readCardCollection().packs[chosen.id]).toBe(9);
  expect(readCardCollection().pending.setId).toBe(chosen.id);
});
test("the tray offers resume when another pack is already in progress", () => {
  collectPack("kanto");
  ripOwnedPack("kanto");
  const before = readCardCollection().pending,
    navigate = jest.fn();
  act(() => root.render(<CardPacks onInventory={navigate} />));
  act(() => host.querySelectorAll(".vend-slot")[1].click());
  act(() => button("Collect Pack").click());
  act(() => button("Resume open pack").click());
  expect(navigate).toHaveBeenCalledWith("packs");
  expect(readCardCollection().pending).toEqual(before);
  expect(readCardCollection().packs[packs[1].id]).toBe(1);
});
test("finishing five flips shows one recap and consumes no extra pack", () => {
  collectPack("kanto", 2);
  ripOwnedPack("kanto");
  act(() => root.render(<CardCollection />));
  for (let n = 0; n < 5; n++) {
    act(() => button("Reveal Card").click());
    act(() => button(n === 4 ? "Finish Pack" : "Next Card").click());
  }
  expect(host.querySelectorAll(".quick-card-grid .tcg-card")).toHaveLength(5);
  expect(readCardCollection().pending).toBeNull();
  act(() => button("View Binder").click());
  const state = readCardCollection();
  expect(state.packs.kanto).toBe(1);
  expect(
    Object.values(state.cards).reduce((total, c) => total + c.quantity, 0),
  ).toBe(5);
});
