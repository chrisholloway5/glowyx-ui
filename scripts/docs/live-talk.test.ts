// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { talk, talkScript } from "./live-talk.ts";

const home = "https://example.com";
const said = vi.fn();
const around = { postMessage: said } as unknown as Window;
const classes = () => new Promise((done) => setTimeout(done));

/** What the page around it says, or somebody else. */
const hear = (data: unknown, { origin = home, source = around } = {}) =>
  dispatchEvent(new MessageEvent("message", { data, origin, source }));

let device = false;
/** A page keeps its ears for as long as it is there. Here one follows on the other. */
let ears: (() => void)[] = [];
beforeEach(() => {
  device = false;
  const listen = window.addEventListener.bind(window);
  vi.spyOn(window, "addEventListener").mockImplementation((type: string, listener: unknown) => {
    listen(type, listener as EventListener);
    ears.push(() => removeEventListener(type, listener as EventListener));
  });
  const { observe } = MutationObserver.prototype;
  vi.spyOn(MutationObserver.prototype, "observe").mockImplementation(function (
    this: MutationObserver,
    ...on
  ) {
    observe.apply(this, on);
    ears.push(() => this.disconnect());
  });
  vi.stubGlobal("matchMedia", () => ({ matches: device }));
  vi.stubGlobal("navigation", new EventTarget());
  vi.spyOn(window, "parent", "get").mockReturnValue(around);
  history.replaceState(null, "", "/templates/shop/");
});
afterEach(() => {
  for (const close of ears) close();
  ears = [];
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  said.mockClear();
  localStorage.clear();
  document.documentElement.className = "";
});

describe("a live template in a frame", () => {
  it("says its page when it wakes up, when it goes to another, and when it is asked", () => {
    talk(home);
    expect(said.mock.calls).toEqual([[{ page: "/templates/shop/", awake: true }, home]]);
    history.replaceState(null, "", "/templates/shop/pricing/");
    (window as unknown as { navigation: EventTarget }).navigation.dispatchEvent(
      new Event("currententrychange"),
    );
    expect(said).toHaveBeenLastCalledWith({ page: "/templates/shop/pricing/" }, home);
    hear({ asks: true });
    expect(said).toHaveBeenCalledTimes(3);
  });

  it("takes the mode that it is told, as from another tab, and doesn't say it back", async () => {
    const stored = vi.fn();
    addEventListener("storage", stored);
    talk(home);
    said.mockClear();
    hear({ mode: "dark" });
    expect(localStorage.getItem("theme")).toBe("dark");
    expect(stored).toHaveBeenCalledTimes(1);
    expect(stored.mock.calls[0]?.[0]).toMatchObject({ key: "theme", newValue: "dark" });
    // ThemeProvider then changes the class.
    document.documentElement.className = "dark";
    await classes();
    expect(said).not.toHaveBeenCalled();
  });

  it("says the mode when its own switch was pressed, and once", async () => {
    talk(home);
    hear({ mode: "dark" });
    said.mockClear();
    localStorage.setItem("theme", "light");
    document.documentElement.className = "light";
    await classes();
    document.documentElement.className = "light contrast-more";
    await classes();
    expect(said.mock.calls).toEqual([[{ mode: "light" }, home]]);
    // "system" is what the device has.
    device = true;
    localStorage.setItem("theme", "system");
    document.documentElement.className = "dark";
    await classes();
    expect(said).toHaveBeenLastCalledWith({ mode: "dark" }, home);
  });

  it("listens to nobody but the docs around it", () => {
    talk(home);
    said.mockClear();
    hear({ mode: "dark", asks: true }, { origin: "https://example.org" });
    hear({ mode: "dark", asks: true }, { source: window });
    hear({ mode: "purple" });
    hear(null);
    expect(localStorage.getItem("theme")).toBeNull();
    expect(said).not.toHaveBeenCalled();
  });

  it("does nothing where it stands alone", () => {
    vi.spyOn(window, "parent", "get").mockReturnValue(window);
    talk(home);
    hear({ mode: "dark", asks: true });
    expect(localStorage.getItem("theme")).toBeNull();
  });
});

it("is a script of its own, with nothing from outside it", () => {
  const script = talkScript(home);
  expect(script).toMatch(/^<script>\(.+\)\("https:\/\/example\.com"\)<\/script>$/s);
  // The same as when it is called, so nothing in it leads out of it.
  const code = script.slice("<script>".length, -"</script>".length);
  new Function("window", "parent", "location", code)(window, around, location);
  expect(said).toHaveBeenLastCalledWith({ page: "/templates/shop/", awake: true }, home);
});
