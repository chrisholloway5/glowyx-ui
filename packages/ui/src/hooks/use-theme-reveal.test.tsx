import { act, render } from "@testing-library/react";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setReducedMotion } from "../../test/observers.js";
import { type ThemeRevealOptions, useThemeReveal } from "./use-theme-reveal.js";

let reveal: ReturnType<typeof useThemeReveal>;
let setTheme: (theme: string) => void;

function Page(options: ThemeRevealOptions) {
  const [theme, set] = useState("light");
  setTheme = set;
  reveal = useThemeReveal(options);
  return <p>{theme}</p>;
}

/** One run of a made-up browser: `next` is its next frame, and `end` the end of what moves. */
interface Run {
  css: string;
  next: () => void;
  end: () => Promise<void>;
}
let runs: Run[];

const styles = () => [...document.head.querySelectorAll("style")].map((one) => one.textContent);

beforeEach(() => {
  runs = [];
  document.startViewTransition = ((update: () => void) => {
    let finish = () => {};
    const finished = new Promise<void>((done) => {
      finish = done;
    });
    runs.push({
      css: styles().at(-1) ?? "",
      next: update,
      end: async () => {
        finish();
        await finished;
        await Promise.resolve();
      },
    });
    return {
      finished,
      skipTransition: () => finish(),
      ready: Promise.reject(new DOMException("skipped", "AbortError")),
    };
  }) as unknown as typeof document.startViewTransition;
});
afterEach(async () => {
  for (const run of runs) await run.end();
  document.head.replaceChildren();
  Reflect.deleteProperty(document, "startViewTransition");
  vi.restoreAllMocks();
});

describe("useThemeReveal", () => {
  it("makes the change once, in the browser's own time, and draws it before the picture is taken", () => {
    const { container } = render(<Page />);
    const change = vi.fn(() => setTheme("dark"));
    reveal(change);
    expect(change).not.toHaveBeenCalled();
    act(() => {
      runs[0]?.next();
      expect(container).toHaveTextContent("dark");
    });
    expect(change).toHaveBeenCalledTimes(1);
  });

  it("opens a circle from the middle of the element to the farthest corner", () => {
    render(<Page />);
    const button = document.createElement("button");
    vi.spyOn(button, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 48, 36));
    reveal(() => {}, button);
    // The window is 1024 by 768: from 24, 18 it is 1000 across and 750 down.
    expect(runs[0]?.css).toContain("from { clip-path:circle(0px at 24px 18px) }");
    expect(runs[0]?.css).toContain("to { clip-path:circle(1250px at 24px 18px) }");
    expect(runs[0]?.css).toContain("400ms");
  });

  it.each([
    ["none", () => null],
    ["one that isn't shown", () => document.createElement("button")],
  ])("starts in the middle of the window with %s", (_, from) => {
    render(<Page />);
    reveal(() => {}, from());
    expect(runs[0]?.css).toContain("circle(640px at 512px 384px)");
  });

  it.each([
    ["wipe", "from { clip-path:inset(0 0 100% 0) }"],
    ["fade", "from { opacity:0 }"],
  ] as const)("takes another shape: %s", (shape, css) => {
    render(<Page shape={shape} duration={250} />);
    reveal(() => {});
    expect(runs[0]?.css).toContain(css);
    expect(runs[0]?.css).toContain("250ms");
  });

  it("leaves the page's own styles as they were after the run", async () => {
    render(<Page />);
    const own = document.head.appendChild(document.createElement("style"));
    own.textContent = "::view-transition-new(root) { animation-duration: 1s }";
    const before = styles();
    reveal(() => {});
    expect(styles()).toHaveLength(before.length + 1);
    await runs[0]?.end();
    expect(styles()).toEqual(before);
    own.remove();
  });

  it("starts a second run without waiting, and each takes only its own rules away", async () => {
    render(<Page />);
    reveal(() => {});
    reveal(() => {});
    expect(runs).toHaveLength(2);
    await runs[0]?.end();
    expect(styles()).toEqual([runs[1]?.css]);
    await runs[1]?.end();
    expect(styles()).toEqual([]);
  });

  it("ends the run at a press, which the browser gives to html, and makes it again", async () => {
    render(<Page />);
    const pressed = vi.fn();
    const button = document.body.appendChild(document.createElement("button"));
    button.addEventListener("click", pressed);
    document.elementFromPoint = (x, y) => (x === 24 && y === 18 ? button : null);
    const press = (at: Element) =>
      at.dispatchEvent(
        new MouseEvent("click", { bubbles: true, ctrlKey: true, clientX: 24, clientY: 18 }),
      );

    reveal(() => {});
    press(document.documentElement);
    await runs[0]?.end();
    expect(pressed).toHaveBeenCalledTimes(1);
    const again: MouseEvent | undefined = pressed.mock.calls[0]?.[0];
    expect([again?.ctrlKey, again?.clientX, again?.clientY]).toEqual([true, 24, 18]);
    expect(styles()).toEqual([]);
    // Without a run it is the page's own business.
    press(document.documentElement);
    await Promise.resolve();
    expect(pressed).toHaveBeenCalledTimes(1);
    button.remove();
    Reflect.deleteProperty(document, "elementFromPoint");
  });

  it("reports an error in the change, and ends the run", async () => {
    render(<Page />);
    const report = vi.fn();
    vi.stubGlobal("reportError", report);
    const error = new Error("no such theme");
    reveal(() => {
      throw error;
    });
    expect(styles()).toHaveLength(1);
    expect(() => runs[0]?.next()).not.toThrow();
    expect(report).toHaveBeenCalledExactlyOnceWith(error);
    await vi.waitFor(() => expect(styles()).toEqual([]));
    vi.unstubAllGlobals();
  });

  it("makes the change at once with reduced motion, also when that is switched on later", () => {
    render(<Page />);
    act(() => setReducedMotion(true));
    const change = vi.fn();
    reveal(change);
    expect(change).toHaveBeenCalledTimes(1);
    expect(runs).toHaveLength(0);
    expect(styles()).toEqual([]);
  });

  it.each([
    [
      "in a hidden tab",
      () => vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden"),
    ],
    ["without view transitions", () => Reflect.deleteProperty(document, "startViewTransition")],
  ])("makes the change at once %s, and hands its error on", (_, prepare) => {
    render(<Page />);
    prepare();
    const change = vi.fn();
    reveal(change);
    expect(change).toHaveBeenCalledTimes(1);
    expect(() =>
      reveal(() => {
        throw new Error("no such theme");
      }),
    ).toThrow("no such theme");
    expect(runs).toHaveLength(0);
  });

  it.each([0, -1, Number.NaN])("has no run of %s ms", (duration) => {
    render(<Page duration={duration} />);
    const change = vi.fn();
    reveal(change);
    expect(change).toHaveBeenCalledTimes(1);
    expect(runs).toHaveLength(0);
  });

  it("gives back the same function in every render, and works on a server", () => {
    const { rerender } = render(<Page />);
    const first = reveal;
    rerender(<Page shape="wipe" />);
    expect(reveal).toBe(first);
    reveal(() => {});
    expect(runs[0]?.css).toContain("inset(0)");
    expect(renderToString(<Page />)).toBe("<p>light</p>");
  });
});
