import { act } from "react";
import { createRoot } from "react-dom/client";
import CardAlbum from "./CardAlbum";
import { cardCatalog } from "./CardCatalog";
let host, root;
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  delete global.IS_REACT_ACT_ENVIRONMENT;
});
const button = (label) =>
  [...host.querySelectorAll("button")].find((b) => b.textContent === label);
function render(cards = {}) {
  act(() =>
    root.render(
      <CardAlbum
        cards={cards}
        renderCard={(c) => <span>{c.name} owned</span>}
      />,
    ),
  );
}
function change(node, value) {
  act(() => {
    node.value = value;
    node.dispatchEvent(new Event("change", { bubbles: true }));
  });
}
test("binder paginates the complete checklist and combines ownership, set and rarity filters", () => {
  const card = cardCatalog.find((c) => c.tier === "SIR");
  render({ owned: { ...card, quantity: 4 } });
  expect(host.textContent).toContain(`1 / ${cardCatalog.length} Collected`);
  expect(host.querySelectorAll(".owned-card-slot")).toHaveLength(1);
  act(() => button("Full Checklist").click());
  expect(host.querySelectorAll(".card-album-grid > button")).toHaveLength(18);
  const first = host.querySelector("[data-card-id]").dataset.cardId;
  act(() => host.querySelector('[aria-label="Next page"]').click());
  expect(host.querySelectorAll(".card-album-grid > button")).toHaveLength(18);
  expect(host.querySelector("[data-card-id]").dataset.cardId).not.toBe(first);
  act(() => button("Missing Cards").click());
  expect(host.querySelectorAll(".owned-card-slot")).toHaveLength(0);
  expect(host.textContent).toContain(`${cardCatalog.length - 1} missing cards`);
  const filters = host.querySelectorAll(".album-filters select");
  change(filters[0], card.setId);
  change(filters[1], "SIR");
  const matches = cardCatalog.filter(
    (c) => c.setId === card.setId && c.tier === "SIR" && c.id !== card.id,
  ).length;
  expect(host.querySelectorAll(".card-album-grid > button")).toHaveLength(
    matches,
  );
  act(() => button("My Cards").click());
  expect(host.querySelectorAll(".owned-card-slot")).toHaveLength(1);
});
test("card inspection replaces the grid, supports keyboard browsing and Escape returns to the binder", () => {
  render();
  act(() => host.querySelector(".missing-card-slot").click());
  expect(host.querySelector(".card-album-grid")).toBeNull();
  expect(host.querySelector(".card-inspection-screen")).toBe(
    document.activeElement,
  );
  const first = host.querySelector(".missing-card-detail h3").textContent;
  act(() =>
    document.activeElement.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
    ),
  );
  expect(host.querySelector(".missing-card-detail h3").textContent).not.toBe(
    first,
  );
  const escape = new KeyboardEvent("keydown", {
    key: "Escape",
    bubbles: true,
    cancelable: true,
  });
  act(() => document.activeElement.dispatchEvent(escape));
  expect(escape.defaultPrevented).toBe(true);
  expect(host.querySelector(".card-album-grid")).not.toBeNull();
});

test("favorites are limited to owned prints and remain selectable from the binder", () => {
  const card = cardCatalog[0];
  render({ owned: { ...card, quantity: 1 } });
  act(() => host.querySelector(".owned-card-slot").click());
  act(() => button("☆ Add Favorite").click());
  expect(button("★ Favorite").getAttribute("aria-pressed")).toBe("true");
  act(() => button("← Back to Binder").click());
  act(() => button("Favorites Only").click());
  expect(host.querySelectorAll(".card-album-grid>button")).toHaveLength(1);
});
test("phone binder turns one sleeve per swipe and restores focus after inspection crosses a page", () => {
  const media = window.matchMedia;
  window.matchMedia = () => ({ matches: true });
  try {
    render();
    const slots = () => host.querySelectorAll(".card-album-grid > button");
    expect(slots()).toHaveLength(9);
    act(() => slots()[8].click());
    act(() => host.querySelector('[aria-label="Next card"]').click());
    act(() => button("← Back to Binder").click());
    expect(slots()[0].dataset.cardId).toBe(cardCatalog[9].id);
    expect(document.activeElement).toBe(slots()[0]);
    const node = slots()[0];
    act(() => {
      for (const [type, x] of [
        ["pointerdown", 40],
        ["pointerup", 160],
      ]) {
        const event = new Event(type, { bubbles: true });
        Object.assign(event, { button: 0, clientX: x, clientY: 80 });
        node.dispatchEvent(event);
      }
    });
    expect(slots()[0].dataset.cardId).toBe(cardCatalog[0].id);
    expect(host.querySelector(".card-inspection-screen")).toBeNull();
  } finally {
    window.matchMedia = media;
  }
});
