import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mediaStore } from "./media-store.js";

const WIDE = "(min-width: 48rem)";

/** A window whose answers a test sets, with a list for each time it is asked. */
function stubMedia(answers: Record<string, boolean> = {}) {
  const lists: { query: string; target: EventTarget; add: ReturnType<typeof vi.fn> }[] = [];
  const listeners = new Set<() => void>();
  const matchMedia = vi.fn((query: string) => {
    const add = vi.fn((_: string, listener: () => void) => listeners.add(listener));
    const list = {
      get matches() {
        return answers[query] ?? false;
      },
      media: query in answers ? query : "not all",
      addEventListener: add,
      removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
    };
    lists.push({ query, target: new EventTarget(), add });
    return list;
  });
  vi.stubGlobal("matchMedia", matchMedia);
  return {
    matchMedia,
    listeners,
    set(query: string, matches: boolean) {
      answers[query] = matches;
      for (const listener of [...listeners]) listener();
    },
  };
}

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  warn.mockRestore();
});

describe("mediaStore", () => {
  it("is the same object for the same query, also while nobody listens", () => {
    expect(mediaStore(WIDE)).toBe(mediaStore(WIDE));
    expect(mediaStore(WIDE)).not.toBe(mediaStore("print"));
  });

  it("adds one listener for two subscribers and removes it with the last", () => {
    const media = stubMedia({ [WIDE]: false });
    const store = mediaStore(WIDE);
    const first = vi.fn();
    const second = vi.fn();
    const stopFirst = store.subscribe(first);
    const stopSecond = store.subscribe(second);
    expect(media.listeners.size).toBe(1);

    media.set(WIDE, true);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
    expect(store.matches()).toBe(true);

    stopFirst();
    stopFirst();
    expect(media.listeners.size).toBe(1);
    stopSecond();
    expect(media.listeners.size).toBe(0);
  });

  it("asks the browser for one list, however many ask it before anybody listens", () => {
    const media = stubMedia({ [WIDE]: true });
    const store = mediaStore(WIDE);
    for (let i = 0; i < 300; i++) expect(store.matches()).toBe(true);
    const stop = store.subscribe(() => {});
    expect(media.matchMedia.mock.calls.filter(([query]) => query === WIDE).length).toBeLessThan(4);
    stop();
  });

  it("listens again after everybody left", () => {
    const media = stubMedia({ [WIDE]: false });
    const store = mediaStore(WIDE);
    store.subscribe(() => {})();
    const onChange = vi.fn();
    const stop = store.subscribe(onChange);
    media.set(WIDE, true);
    expect(onChange).toHaveBeenCalledTimes(1);
    stop();
  });

  it("lets one subscriber stop another, or add one, while they are told", () => {
    const media = stubMedia({ [WIDE]: false });
    const store = mediaStore(WIDE);
    const stops: (() => void)[] = [];
    const late = vi.fn();
    const stopped = vi.fn();
    const after = vi.fn();
    stops.push(
      store.subscribe(() => {
        stops[1]?.();
        stops.push(store.subscribe(late));
      }),
      store.subscribe(stopped),
      store.subscribe(after),
    );
    media.set(WIDE, true);
    expect(stopped).not.toHaveBeenCalled();
    expect(after).toHaveBeenCalledTimes(1);
    expect(late).not.toHaveBeenCalled();
    for (const stop of stops) stop();
    expect(media.listeners.size).toBe(0);
  });

  it("counts one function that subscribes twice as two", () => {
    const media = stubMedia({ [WIDE]: false });
    const onChange = vi.fn();
    const stop = mediaStore(WIDE).subscribe(onChange);
    const stopToo = mediaStore(WIDE).subscribe(onChange);
    stop();
    media.set(WIDE, true);
    expect(onChange).toHaveBeenCalledTimes(1);
    stopToo();
  });

  it("is false without matchMedia", () => {
    vi.stubGlobal("matchMedia", undefined);
    const store = mediaStore("(min-width: 1px)");
    expect(store.matches()).toBe(false);
    expect(() => store.subscribe(() => {})()).not.toThrow();
  });

  it.each([
    ["can't be read at all", "min-width: 3px", {}],
    ["has a mistake in it", "(min-width 3rem)", { all: true, "(min-width 3rem)": false }],
  ])("warns once of a query that %s", (_, query, answers) => {
    stubMedia(answers);
    const store = mediaStore(query);
    expect(store.matches()).toBe(false);
    store.subscribe(() => {})();
    store.matches();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain(query);
  });

  it("doesn't warn of a query that is only false now, nor in production", () => {
    stubMedia({ all: true, "(min-width: 7rem)": false, "not ((min-width: 7rem))": true });
    mediaStore("(min-width: 7rem)").matches();
    mediaStore("not all").matches();
    vi.stubEnv("NODE_ENV", "production");
    mediaStore("min-width: 8px").matches();
    expect(warn).not.toHaveBeenCalled();
  });
});
