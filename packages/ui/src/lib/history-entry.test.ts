import { beforeEach, describe, expect, it, vi } from "vitest";
import { addEntry, goBy, isOnTheWay, isOurs, letScroll, noteScroll } from "./history-entry.js";

const popped = () =>
  new Promise<Event>((done) => window.addEventListener("popstate", done, { once: true }));

let own: ScrollRestoration = "auto";
beforeEach(() => {
  own = "auto";
  // jsdom has none.
  Object.defineProperty(history, "scrollRestoration", {
    configurable: true,
    get: () => own,
    set: (value: ScrollRestoration) => {
      own = value;
    },
  });
  history.pushState(null, "", "/shop");
});

describe("history-entry", () => {
  it("keeps the scrolling of the entry below for a page that was loaded at ours", async () => {
    noteScroll();
    own = "manual";
    letScroll();
    await vi.waitFor(() => expect(own).toBe("auto"));
  });

  it("tells a router of an entry with another address alone", () => {
    const push = vi.spyOn(history, "pushState");
    addEntry({ at: 1 });
    expect(push).not.toHaveBeenCalled();
    expect([history.state, location.pathname]).toEqual([{ at: 1 }, "/shop"]);
    addEntry({ at: 2 }, "/shop/5");
    expect(push).toHaveBeenCalledTimes(1);
    expect(location.pathname).toBe("/shop/5");
    push.mockRestore();
  });

  it("goes one way at a time, and tells it from somebody's Back", async () => {
    addEntry({ at: 1 });
    addEntry({ at: 2 });
    goBy(-1);
    expect(isOnTheWay()).toBe(true);
    // Another one at the same moment.
    goBy(-1);
    const event = await popped();
    expect(history.state).toEqual({ at: 1 });
    expect([isOurs(event), isOurs(event), isOnTheWay()]).toEqual([true, true, false]);
    history.back();
    expect(isOurs(await popped())).toBe(false);
  });

  it("can go again when nobody was there to hear of the last way, or it led nowhere", async () => {
    addEntry({ at: 1 });
    addEntry({ at: 2 });
    goBy(-1);
    await popped();
    expect(isOnTheWay()).toBe(false);

    const go = vi.spyOn(history, "go").mockImplementation(() => {});
    const now = vi.spyOn(performance, "now").mockReturnValue(5000);
    goBy(-1);
    goBy(-1);
    expect(go).toHaveBeenCalledTimes(1);
    now.mockReturnValue(6500);
    goBy(-1);
    expect(go).toHaveBeenCalledTimes(2);
    vi.restoreAllMocks();
  });
});
