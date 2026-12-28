import { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import WorldMode from "./WorldMode";
import { createWorld } from "./engine";
import { miniPoint } from "./MiniMap";
import { GAME_PORTALS } from "./RoomGames";
import { readOutfitSlots, upsertOutfitSlot } from "./CustomWardrobe";

jest.mock("./engine", () => ({ createWorld: jest.fn() }));
jest.mock("./SpritePose", () => () => null);
jest.mock("./RoomContent", () => () => null);
let host, root, game, callbacks;
const status = {
  loading: false,
  character: "masyn",
  position: { x: 0, z: 9 },
  gems: 0,
};
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  game = {
    freeze: jest.fn(),
    travel: jest.fn(),
    walkToRide: jest.fn(() => true),
    dispose: jest.fn(),
  };
  createWorld.mockImplementation((_, events) => {
    callbacks = events;
    return game;
  });
  act(() =>
    root.render(
      <MemoryRouter
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <WorldMode />
      </MemoryRouter>,
    ),
  );
  act(() => callbacks.onStatus(status));
  act(() => host.querySelector(".world-welcome button").click());
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  jest.clearAllMocks();
  delete global.IS_REACT_ACT_ENVIRONMENT;
});
function openMap() {
  act(() => host.querySelector('[aria-label="Open island map"]').click());
  return host.querySelector(".world-map-panel");
}
test("Map opens the real island layout with the latest position, then closes when a home is selected", () => {
  expect(host.querySelector(".world-touch")).toBeNull();
  expect(host.querySelector('[aria-label="Move up"]')).toBeNull();
  act(() => callbacks.onMap({ x: 12, z: 10 }, true, null));
  const panel = openMap();
  expect(panel.getAttribute("role")).toBe("dialog");
  expect(panel.getAttribute("aria-label")).toBe("Island map");
  expect(panel.querySelector(".mini-terrain")).not.toBeNull();
  const player = panel.querySelector(".mini-player");
  expect(parseFloat(player.style.left)).toBeCloseTo(
    miniPoint({ x: 12, z: 10 }).left,
  );
  expect(parseFloat(player.style.top)).toBeCloseTo(
    miniPoint({ x: 12, z: 10 }).top,
  );
  expect(player.dataset.mode).toBe("surf");
  act(() => panel.querySelector('[aria-label="Fly to Skills"]').click());
  expect(game.travel).toHaveBeenLastCalledWith("skills");
  expect(host.querySelector(".world-map-panel")).toBeNull();
  expect(game.freeze).toHaveBeenLastCalledWith(false);
});
test("the map's pond shortcut starts surfing travel; indoor rentals stay disabled", () => {
  let panel = openMap();
  act(() => panel.querySelector('[aria-label="Fly to pond and surf"]').click());
  expect(game.travel).toHaveBeenLastCalledWith("pond");
  expect(host.querySelector(".world-map-panel")).toBeNull();
  act(() => callbacks.onStatus({ ...status, room: "skills" }));
  panel = openMap();
  expect(
    [...panel.querySelectorAll(".mini-ride")].every(
      (button) => button.disabled,
    ),
  ).toBe(true);
  act(() => panel.querySelector('[aria-label="Fly to Resume"]').click());
  expect(game.travel).toHaveBeenLastCalledWith("resume");
});
test("rental shortcuts start only after the popup has closed and the engine is unpaused", () => {
  const panel = openMap();
  expect(game.freeze).toHaveBeenLastCalledWith(true);
  act(() => panel.querySelector('[aria-label="Walk to Jet ski"]').click());
  expect(host.querySelector(".world-map-panel")).toBeNull();
  expect(game.walkToRide).toHaveBeenLastCalledWith("jetski");
  expect(game.freeze).toHaveBeenLastCalledWith(false);
  expect(game.freeze.mock.invocationCallOrder.at(-1)).toBeLessThan(
    game.walkToRide.mock.invocationCallOrder.at(-1),
  );
});
test("Help explains tap, double tap, pinch, map travel and touch actions without a direction pad", () => {
  act(() => host.querySelector('[aria-label="Open game controls"]').click());
  const panel = host.querySelector(".world-dialog");
  expect(panel.textContent).toContain("Mobile & tablet");
  expect(panel.textContent).toContain("Double-tap the same spot to run");
  expect(panel.textContent).toContain("Pinch with two fingers");
  expect(panel.textContent).toContain("Open Map");
  expect(panel.textContent).toContain("Shake tree · find bugs");
  expect(panel.textContent).toContain("Gently catch");
  expect(panel.textContent).toContain("Phone or tablet");
  expect(panel.textContent).toContain("How to catch aquatic life");
  expect(panel.textContent).not.toContain("direction pad");
  act(() => panel.querySelector('[aria-label="Close panel"]').click());
  expect(host.querySelector(".world-dialog")).toBeNull();
});

test("the progress badge opens a named journal with visited homes, discovered secrets and float progress", () => {
  act(() => callbacks.onVisit("skills"));
  act(() => callbacks.onEvent({ type: "secret", id: "game-home" }));
  act(() => host.querySelector('[aria-label="Close panel"]').click());
  act(() =>
    callbacks.onStatus({
      ...status,
      hunt: true,
      floatCount: 1,
      foundFloats: ["float-1"],
    }),
  );
  const badge = host.querySelector('[aria-label="Open island journal"]');
  expect(badge.textContent).toContain("1 / 6 places visited");
  expect(badge.textContent).toContain("1 secrets found");
  act(() => badge.click());
  expect(host.querySelector('[aria-label="Island Passport"]')).not.toBeNull();
  act(() =>
    [...host.querySelectorAll("button")]
      .find((b) => b.textContent === "Discoveries & Secrets")
      .click(),
  );
  const panel = host.querySelector('[aria-label="Island journal"]');
  expect(panel).not.toBeNull();
  expect(panel.textContent).toContain(GAME_PORTALS["game-home"].title);
  expect(panel.textContent).toContain("Glass floats · 1 / 20");
  expect(
    panel.querySelectorAll('.journal-places [data-found="true"]'),
  ).toHaveLength(1);
  expect(
    panel.querySelectorAll('.journal-floats [data-found="true"]'),
  ).toHaveLength(1);
  expect(game.freeze).toHaveBeenLastCalledWith(true);
  act(() => panel.querySelector('[aria-label="Close panel"]').click());
  expect(game.freeze).toHaveBeenLastCalledWith(false);
});

test("the goose couple has one menu and both partners remain selected after feeding", () => {
  game.playDuck = jest.fn(() => true);
  const pair = {
    type: "duck",
    id: "goose-pair",
    name: "Haymitch and Lenore Dove",
    members: [
      { id: "canada-goose", name: "Haymitch", art: "goose-canada" },
      { id: "white-goose", name: "Lenore Dove", art: "goose-white" },
    ],
  };
  act(() => callbacks.onEvent(pair));
  expect(host.textContent).toContain("Play with Haymitch and Lenore Dove");
  expect(host.textContent).toContain("Feed, pet or chase both geese together");
  const feed = [...host.querySelectorAll("button")].find(
    (b) => b.textContent === "Feed some peas",
  );
  act(() => feed.click());
  expect(game.playDuck).toHaveBeenCalledWith("goose-pair", "feed");
  act(() =>
    callbacks.onEvent({ ...pair, type: "duck-finished", kind: "feed" }),
  );
  expect(host.textContent).toContain("Play with Haymitch and Lenore Dove");
});

test("the Lodge library opens all cartridges and unloads a player when returning to the shelf", () => {
  act(() => callbacks.onEvent({ type: "room-arcade", id: "lodge-arcade" }));
  const panel = host.querySelector('[aria-label="Windfall Arcade"]');
  expect(panel.querySelectorAll(".game-cartridge")).toHaveLength(18);
  expect(game.freeze).toHaveBeenLastCalledWith(true);
  act(() =>
    panel
      .querySelector(".game-library-category:last-child .game-cartridge")
      .click(),
  );
  expect(panel.querySelector("iframe").getAttribute("src")).toContain(
    "/emulator/player.html?game=",
  );
  act(() => panel.querySelector(".room-arcade-return button").click());
  expect(panel.querySelector("iframe")).toBeNull();
  expect(panel.querySelectorAll(".game-cartridge")).toHaveLength(18);
  act(() => panel.querySelector('[aria-label="Close panel"]').click());
  expect(game.freeze).toHaveBeenLastCalledWith(false);
});

test("the offering announces the saved discovery, and the letter opens only on interaction", () => {
  act(() => callbacks.onEvent({ type: "room-unlocked", id: "love-letter" }));
  expect(host.querySelector(".world-dialog")).toBeNull();
  expect(JSON.parse(localStorage.getItem("masyn-world-v1")).secrets).toContain(
    "love-letter",
  );
  act(() => callbacks.onEvent({ type: "love-letter", id: "love-letter" }));
  const panel = host.querySelector('[aria-label="A Message For My Love"]');
  expect(panel.textContent).toContain(
    "You are everything to me. I love you, always.",
  );
  expect(panel.textContent).toContain("— Masyn ♥");
  act(() => panel.querySelector('[aria-label="Close panel"]').click());
  expect(game.freeze).toHaveBeenLastCalledWith(false);
});

test("the room computer opens the shared ASCII app and Escape returns to exploring", async () => {
  await act(async () =>
    callbacks.onEvent({ type: "room-ascii", id: "portfolio-ascii" }),
  );
  const dialog = host.querySelector(
    '[role="dialog"][aria-label="ASCII Studio"]',
  );
  expect(dialog).not.toBeNull();
  expect(dialog.textContent).toContain("Galaxies");
  expect(dialog.textContent).toContain("Game Worlds");
  act(() =>
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    ),
  );
  expect(
    host.querySelector('[role="dialog"][aria-label="ASCII Studio"]'),
  ).toBeNull();
});

test("Leave the Playground Ride remains enabled and calls the explicit cancellation even while interactions are busy", () => {
  game.leavePlayground = jest.fn();
  act(() =>
    callbacks.onStatus({
      ...status,
      playground: true,
      prompt: "Leave the Playground Ride",
      interactionBusy: true,
    }),
  );
  const leave = host.querySelector(".world-interact");
  expect(leave.disabled).toBe(false);
  act(() => leave.click());
  expect(game.leavePlayground).toHaveBeenCalledTimes(1);
});
test("the touch trampoline action calls the ability even while a ride is active", () => {
  game.ability = jest.fn();
  game.leavePlayground = jest.fn();
  act(() =>
    callbacks.onStatus({
      ...status,
      playground: true,
      trampoline: true,
      trampolineTrick: null,
      prompt: "Leave the Playground Ride",
      interactionBusy: true,
    }),
  );
  const trick = host.querySelector(".world-ability-button");
  expect(trick.textContent).toContain("Trick");
  act(() => trick.click());
  expect(game.ability).toHaveBeenCalledTimes(1);
  act(() =>
    callbacks.onStatus({
      ...status,
      playground: true,
      trampoline: true,
      trampolineTrick: "full",
      prompt: "Leave the Playground Ride",
    }),
  );
  expect(host.querySelector(".world-ability-button").textContent).toContain(
    "Full Twist",
  );
  act(() => host.querySelector(".world-interact").click());
  expect(game.leavePlayground).toHaveBeenCalledTimes(1);
});

test("the character menu opens a reversible patch editor with separate saved and equipped designs", () => {
  game.setCustomLook = jest.fn().mockReturnValue(false);
  const context = jest
    .spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockReturnValue(null);
  const click = (label) =>
    act(() =>
      [...host.querySelectorAll("button")]
        .find(
          (b) =>
            b.getAttribute("aria-label") === label || b.textContent === label,
        )
        .click(),
    );
  const slots = () =>
    JSON.parse(localStorage.getItem("world-custom-outfit-slots")).masyn;
  try {
    click("Choose character");
    click("Open Wardrobe");
    click("Draw");
    click("Ink 2");
    click("Mirror");
    click("Row 1, column 1, empty");
    const inkCount = () =>
      host.querySelectorAll('.stitch-grid [aria-label$="ink 2"]').length;
    expect(inkCount()).toBe(2);
    click("Undo");
    expect(inkCount()).toBe(0);
    click("Redo");
    click("Copy to back");
    click("Back");
    expect(inkCount()).toBe(2);
    click("Stamp Fish");
    click("Save Look");
    const [original] = slots();
    expect(original.look.patch.front).toBe("20000002" + "0".repeat(56));
    expect(original.look.patch.back).not.toEqual(original.look.patch.front);
    expect(game.setCustomLook).not.toHaveBeenCalled();
    click("Clear");
    click("Save copy");
    const [copy] = slots();
    expect(copy.look.patch.back).toEqual("0".repeat(64));
    expect(slots()[1]).toEqual(original);
    click("Saved (2)");
    click("Delete " + copy.name);
    click("Cancel");
    expect(slots()).toHaveLength(2);
    click("Delete " + copy.name);
    click("Confirm delete");
    expect(slots()).toEqual([original]);
    click("Wear");
    expect(game.setCustomLook).toHaveBeenCalledWith(original.look);
    expect(host.querySelector(".wardrobe-status").textContent).toMatch(
      /session only/,
    );
  } finally {
    context.mockRestore();
  }
});

test("borrowing clothes preserves the current base and hair, and a patch alone can be reused or undone", () => {
  game.setCustomLook = jest.fn();
  const original = upsertOutfitSlot("ezra", "Harbor", {
    top: "night",
    hair: "halfUp",
    bottom: "denim",
    patch: { back: "2".repeat(64) },
  });
  const context = jest
    .spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockReturnValue(null);
  const click = (label) =>
    act(() =>
      [...host.querySelectorAll("button")]
        .find(
          (b) =>
            b.getAttribute("aria-label") === label || b.textContent === label,
        )
        .click(),
    );
  const browse = () => {
    click("Saved (0)");
    const select = host.querySelector(".wardrobe-source select");
    act(() => {
      select.value = "ezra";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(
      host.querySelector(".wardrobe-slot-actions").textContent,
    ).not.toContain("Delete");
  };
  try {
    act(() =>
      callbacks.onStatus({
        ...status,
        customLook: {
          enabled: true,
          base: "resume",
          hair: "spiky",
          top: "rose",
        },
      }),
    );
    click("Choose character");
    click("Open Wardrobe");
    browse();
    click("Use patch");
    expect(
      host.querySelectorAll('.stitch-grid [aria-label$="ink 2"]'),
    ).toHaveLength(64);
    click("Wear This Look");
    expect(game.setCustomLook).toHaveBeenCalledWith(
      expect.objectContaining({
        top: "rose",
        patch: original.ezra[0].look.patch,
      }),
    );
    click("Undo");
    expect(
      host.querySelectorAll('.stitch-grid [aria-label$="empty"]'),
    ).toHaveLength(64);
    browse();
    click("Try outfit");
    expect(readOutfitSlots()).toEqual(original);
    click("Save Look");
    const after = readOutfitSlots();
    expect(after.masyn[0].look).toMatchObject({
      base: "resume",
      hair: "spiky",
      top: "night",
      bottom: "denim",
      patch: original.ezra[0].look.patch,
    });
    expect(after.ezra).toEqual(original.ezra);
  } finally {
    context.mockRestore();
  }
});

test("wizard wardrobe equips a theme on the selected character through the dialog", () => {
  game.setCustomLook = jest.fn();
  const context = jest
    .spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockReturnValue(null);
  try {
    act(() =>
      callbacks.onStatus({
        ...status,
        character: "ezra",
        room: "resume",
        outfit: null,
      }),
    );
    act(() =>
      callbacks.onEvent({
        type: "room-wardrobe",
        id: "wizard-wardrobe",
        room: "resume",
      }),
    );
    const dialog = host.querySelector(
      '[role="dialog"][aria-label="The Wardrobe"]',
    );
    expect(dialog.textContent).toContain("Ezra's dressing room");
    act(() =>
      [...dialog.querySelectorAll("button")]
        .find((b) => b.textContent === "Themes")
        .click(),
    );
    act(() =>
      [...dialog.querySelectorAll("button")]
        .find((b) => b.textContent.includes("Green Hunter"))
        .click(),
    );
    act(() =>
      [...dialog.querySelectorAll("button")]
        .find((b) => b.textContent === "Wear This Look")
        .click(),
    );
    expect(game.setCustomLook).toHaveBeenCalledWith(
      expect.objectContaining({ top: "hunter", bottom: "sand", enabled: true }),
    );
    act(() =>
      [...dialog.querySelectorAll("button")]
        .find((b) => b.textContent === "Save Look")
        .click(),
    );
    const saved = JSON.parse(localStorage.getItem("world-custom-outfit-slots"));
    expect(saved.ezra).toHaveLength(1);
    expect(saved.ezra[0].look.top).toBe("hunter");
  } finally {
    context.mockRestore();
  }
});
