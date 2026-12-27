import { act, render, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { decodeRemembered, encodeRemembered } from "../lib/remembered.js";
import { type UseVariantOptions, useVariant } from "./use-variant.js";

const log: (string | undefined)[] = [];

function Panel({
  name,
  variants,
  options,
}: {
  name: string;
  variants: readonly string[];
  options?: UseVariantOptions;
}) {
  const variant = useVariant(name, variants, options);
  log.push(variant);
  return <output>{variant ?? "none"}</output>;
}

// A name for each test: the choice of a name lasts for the page, so tests must not share one.
let count = 0;
function nextName() {
  count += 1;
  return `variant-test-${count}`;
}

const keyOf = (name: string) => `glowyx-variant:${name}`;

/** What stands in localStorage. It is written a moment later, or when the page is left. */
function storedOf(name: string) {
  window.dispatchEvent(new Event("pagehide"));
  return decodeRemembered(localStorage.getItem(keyOf(name)), {});
}

const use = (name: string, variants: readonly string[], options: UseVariantOptions = {}) =>
  renderHook(() => useVariant(name, variants, options), { wrapper: StrictMode });

beforeEach(() => {
  log.length = 0;
});
afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("useVariant", () => {
  it("gives undefined on a server and in the first render", () => {
    const name = nextName();
    expect(renderToString(<Panel name={name} variants={["a", "b"]} />)).toContain("none");
    log.length = 0;
    render(
      <StrictMode>
        <Panel name={name} variants={["a", "b"]} />
      </StrictMode>,
    );
    // The first render has nothing yet; the choice comes only after React takes the page over.
    expect(log[0]).toBeUndefined();
  });

  it("keeps the same variant after mounting again", () => {
    const name = nextName();
    const first = use(name, ["a", "b"]);
    const chosen = first.result.current;
    expect(chosen).toBeDefined();
    first.unmount();
    const second = use(name, ["a", "b"]);
    expect(second.result.current).toBe(chosen);
  });

  it("never chooses a variant whose weight is 0", () => {
    const random = vi.spyOn(Math, "random").mockReturnValue(0);
    const one = use(nextName(), ["a", "b", "c"], { weights: [0, 1, 0] });
    expect(one.result.current).toBe("b");
    // If all are 0 they count as 1, so any may come; with 0.99 it is the last.
    random.mockReturnValue(0.99);
    const two = use(nextName(), ["a", "b", "c"], { weights: [0, 0, 0] });
    expect(two.result.current).toBe("c");
  });

  it("gives two components with one name the same variant", () => {
    const name = nextName();
    const one = use(name, ["a", "b"]);
    const two = use(name, ["a", "b"]);
    expect(one.result.current).toBeDefined();
    expect(one.result.current).toBe(two.result.current);
  });

  it("chooses anew when the stored variant is no longer in the list", () => {
    const name = nextName();
    localStorage.setItem(keyOf(name), encodeRemembered("gone", undefined));
    const { result } = use(name, ["a", "b"]);
    expect(result.current).toBeDefined();
    expect(["a", "b"]).toContain(result.current);
    expect(storedOf(name)).toBe(result.current);
  });

  it("shows a forced variant at once, on a server too, and doesn't store it", () => {
    const name = nextName();
    expect(
      renderToString(<Panel name={name} variants={["a", "b"]} options={{ forced: "b" }} />),
    ).toContain("b");
    const { result } = use(name, ["a", "b"], { forced: "b" });
    expect(result.current).toBe("b");
    expect(storedOf(name)).toBeUndefined();
  });

  it("holds the choice for the page when localStorage throws", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("denied");
    });
    const name = nextName();
    const first = use(name, ["a", "b"]);
    const chosen = first.result.current;
    expect(chosen).toBeDefined();
    first.unmount();
    const second = use(name, ["a", "b"]);
    expect(second.result.current).toBe(chosen);
  });

  it("gives undefined for an empty list, and chooses when it is filled", () => {
    const name = nextName();
    const { result, rerender } = renderHook(
      ({ variants }: { variants: readonly string[] }) => useVariant(name, variants),
      { initialProps: { variants: [] as readonly string[] } },
    );
    expect(result.current).toBeUndefined();
    rerender({ variants: ["a"] });
    expect(result.current).toBe("a");
  });

  it("calls onVariantChange once for each mounted component when its variant is known", () => {
    const onVariantChange = vi.fn();
    const name = nextName();
    const { result } = use(name, ["a", "b"], { onVariantChange });
    expect(onVariantChange).toHaveBeenCalledTimes(1);
    expect(onVariantChange).toHaveBeenCalledWith(result.current);
  });

  it("tells once of a forced one too, which is there from the start", () => {
    const onVariantChange = vi.fn();
    use(nextName(), ["a", "b"], { forced: "b", onVariantChange });
    expect(onVariantChange.mock.calls).toEqual([["b"]]);
  });

  it("takes another tab's choice", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const name = nextName();
    const { result } = use(name, ["a", "b"]);
    expect(result.current).toBe("a");
    act(() => {
      storedOf(name);
      localStorage.setItem(keyOf(name), encodeRemembered("b", undefined));
      window.dispatchEvent(new StorageEvent("storage", { key: keyOf(name) }));
    });
    expect(result.current).toBe("b");
  });

  it("keeps the stored variant when the list is reordered", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const name = nextName();
    const first = use(name, ["a", "b"]);
    expect(first.result.current).toBe("a");
    first.unmount();
    const second = use(name, ["b", "a"]);
    expect(second.result.current).toBe("a");
  });

  it("chooses anew when the variants change and the stored one is gone", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const name = nextName();
    const { result, rerender } = renderHook(
      ({ variants }: { variants: readonly string[] }) => useVariant(name, variants),
      { initialProps: { variants: ["a", "b"] as readonly string[] }, wrapper: StrictMode },
    );
    expect(result.current).toBe("a");
    rerender({ variants: ["c", "d"] });
    expect(result.current).toBe("c");
  });

  it("chooses for another name, and tells of it", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const onVariantChange = vi.fn();
    const [first, second] = [nextName(), nextName()];
    const { result, rerender } = renderHook(
      ({ name, weights }: { name: string; weights: number[] }) =>
        useVariant(name, ["a", "b"], { weights, onVariantChange }),
      { initialProps: { name: first, weights: [1, 0] }, wrapper: StrictMode },
    );
    rerender({ name: second, weights: [0, 1] });
    expect(result.current).toBe("b");
    rerender({ name: first, weights: [0, 1] });
    expect(result.current).toBe("a");
    expect(onVariantChange.mock.calls).toEqual([["a"], ["b"], ["a"]]);
  });

  it("chooses itself when the forced one isn't in the list", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    expect(use(nextName(), ["a", "b"], { forced: "old" }).result.current).toBe("a");
  });

  it("leaves another list with the same name alone, as after a new version of the site", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const name = nextName();
    const old = use(name, ["a", "b"]);
    const next = use(name, ["c", "d"]);
    // The two would else take the place from each other for ever, under everybody's eyes.
    expect(old.result.current).toBe("a");
    expect(next.result.current).toBe("c");
    expect(storedOf(name)).toBe("c");
    // Another tab of the old site writes its own.
    act(() => {
      localStorage.setItem(keyOf(name), encodeRemembered("b", undefined));
      window.dispatchEvent(new StorageEvent("storage", { key: keyOf(name) }));
    });
    expect(next.result.current).toBe("c");
    expect(storedOf(name)).toBe("b");
  });

  it("always finds one, also at the very end and with weights that are no numbers", () => {
    vi.spyOn(Math, "random").mockReturnValue(1 - 2 ** -53);
    expect(use(nextName(), ["a", "b", "c"], { weights: [0.1, 0.2, 0.7] }).result.current).toBe("c");
    // The last one here is never to be chosen, however the sums come out.
    const weights = [0.1, 0.2, 0.7, 0];
    expect(use(nextName(), ["a", "b", "c", "d"], { weights }).result.current).toBe("c");
    expect(use(nextName(), ["a", "b"], { weights: [Number.NaN, 1] }).result.current).toBe("b");
  });

  it("keeps the page when the statistics throw", () => {
    const report = vi.fn();
    vi.stubGlobal("reportError", report);
    const error = new Error("ours");
    const onVariantChange = () => {
      throw error;
    };
    const { result } = use(nextName(), ["a"], { onVariantChange });
    expect(result.current).toBe("a");
    expect(report.mock.calls).toEqual([[error]]);
    vi.unstubAllGlobals();
  });

  it("gives the second to one in ten", () => {
    const random = vi.spyOn(Math, "random").mockReturnValue(0.89);
    expect(use(nextName(), ["a", "b"], { weights: [9, 1] }).result.current).toBe("a");
    random.mockReturnValue(0.91);
    expect(use(nextName(), ["a", "b"], { weights: [9, 1] }).result.current).toBe("b");
    // One without a weight counts 1.
    expect(use(nextName(), ["a", "b"], { weights: [9] }).result.current).toBe("b");
  });
});
