import { act } from "react";
import { createRoot } from "react-dom/client";
import RaceGame from "./RaceGame";

test("the standalone race completes with all five riders and releases its animation when closed", () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  jest.useFakeTimers();
  jest.spyOn(document, "hidden", "get").mockReturnValue(false);
  // Race timing and the five rider previews each schedule their own frames.
  // Run this frame's callbacks together and leave new requests for the next.
  const queued = new Map();
  let frame = 0;
  jest.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
    queued.set(++frame, callback);
    return frame;
  });
  jest.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
    queued.delete(id);
  });
  const host = document.createElement("div"),
    root = createRoot(host);
  try {
    act(() => root.render(<RaceGame />));
    expect(host.querySelectorAll(".arcade-race-lane")).toHaveLength(5);
    act(() => host.querySelector("button").click());
    expect(host.querySelector("button").disabled).toBe(true);
    for (
      let time = 100;
      time <= 26000 && host.querySelector("button").disabled;
      time += 100
    ) {
      act(() => {
        for (const [id, callback] of [...queued]) {
          if (queued.delete(id)) callback(time);
        }
      });
    }
    expect(host.querySelector(".arcade-race-result").textContent).toMatch(
      /The winner of this race is .+!/,
    );
    expect(host.querySelectorAll(".race-crown")).toHaveLength(1);
    expect(host.querySelector("button").disabled).toBe(false);
    act(() => host.querySelector("button").click());
    expect(queued.size).toBeGreaterThan(0);
    act(() => root.unmount());
    expect(queued.size).toBe(0);
  } finally {
    jest.restoreAllMocks();
    jest.useRealTimers();
    delete global.IS_REACT_ACT_ENVIRONMENT;
  }
});
