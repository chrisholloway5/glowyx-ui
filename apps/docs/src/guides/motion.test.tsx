// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readSnippet } from "../content/recipes";
import { effectLists } from "../content/what-pieces-do";
import { items } from "../lists/items";
import { drawnGuide } from "../site/drawn-guide.test-util";
import { useMotionPaused } from "../site/motion";
import { MOTION_KEY } from "../site/motion-key";
import { PauseButton } from "../snippets/page-motion";
import { Hero } from "../snippets/page-motion-hero";
import { Ticker } from "../snippets/ticker";
import { MotionPanel } from "./motion-panel";

const { asked } = vi.hoisted(() => ({ asked: { inView: true, visible: true, reduced: false } }));
vi.mock("glowyx-ui", async (original) => ({
  ...(await original<typeof import("glowyx-ui")>()),
  useInView: () => asked.inView,
  usePageVisible: () => asked.visible,
  useReducedMotion: () => asked.reduced,
}));

const kept = new Map<string, string>();
beforeEach(() => {
  kept.clear();
  delete document.documentElement.dataset.motion;
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => kept.set(key, value),
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  Object.assign(asked, { inView: true, visible: true, reduced: false });
});

describe("The effects of the guide", () => {
  it("are all there, each in one list", async () => {
    const effects = items.filter(({ kind }) => kind === "effect");
    const lists = Object.values(effectLists);
    expect(lists.flat().sort()).toEqual(effects.map(({ id }) => id).sort());
    for (const list of lists) expect(list).not.toEqual([]);
    const { page } = await drawnGuide("motion");
    const list = page
      .querySelector("#which-effects-pause")
      ?.closest("section")
      ?.querySelector("ul");
    const links = [...(list?.querySelectorAll("a") ?? [])].map((a) => a.textContent);
    expect(links.sort()).toEqual(effects.map(({ title }) => title).sort());
  });
});

describe("The other pieces that go on moving", () => {
  it.each([
    ["voice-orb", "paused"],
    ["status", "pulse"],
    ["indicator", "pulse"],
    ["liquid-gauge", "playing"],
    ["live-chart", "paused"],
    ["bar-race-chart", "playing"],
  ])("%s takes %s", (id, prop) => {
    const item = items.find((one) => one.id === id);
    const props = item && "props" in item ? item.props : [];
    expect(props.flatMap(({ rows }) => Object.keys(rows))).toContain(prop);
  });
});

function Site() {
  return <p>{useMotionPaused() ? "site paused" : "site moving"}</p>;
}

describe("The button for a page", () => {
  it("is the site's one setting, and says what it will do", async () => {
    expect(readSnippet("page-motion.tsx")).toContain(`const key = "${MOTION_KEY}";`);
    render(
      <>
        <MotionPanel />
        <Site />
      </>,
    );
    const button = screen.getByRole("button", { name: "Pause motion" });
    expect(button.hasAttribute("aria-pressed")).toBe(false);
    await act(async () => void fireEvent.click(button));
    expect(screen.getByRole("button", { name: "Play motion" })).toBe(button);
    expect(screen.queryByText("site paused")).not.toBeNull();
    expect(kept.get(MOTION_KEY)).toBe("off");
    await act(async () => void fireEvent.click(button));
    expect(screen.queryByText("site moving")).not.toBeNull();
    expect(kept.get(MOTION_KEY)).toBe("on");
  });

  it("remembers the last visit without a warning while React starts", async () => {
    kept.set(MOTION_KEY, "off");
    const error = vi.spyOn(console, "error");
    const container = document.createElement("div");
    document.body.append(container);
    container.innerHTML = renderToString(<Hero />);
    expect(container.textContent).toContain("Pause motion");
    await act(async () => void render(<Hero />, { container, hydrate: true }));
    expect(container.textContent).toContain("Play motion");
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it("works while storage is blocked", async () => {
    const blocked = () => {
      throw new Error("blocked");
    };
    vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked });
    render(<PauseButton />);
    await act(async () => void fireEvent.click(screen.getByRole("button")));
    expect(screen.getByRole("button").textContent).toBe("Play motion");
  });
});

describe("The counter", () => {
  it("runs only on screen, in a visible tab and without reduced motion", () => {
    vi.useFakeTimers();
    const count = () => {
      const { container } = render(<Ticker />);
      act(() => void vi.advanceTimersByTime(2000));
      const text = container.textContent;
      cleanup();
      return text;
    };
    expect(count()).toBe("2");
    for (const change of [{ inView: false }, { visible: false }, { reduced: true }]) {
      Object.assign(asked, { inView: true, visible: true, reduced: false }, change);
      expect(count(), JSON.stringify(change)).toBe("0");
    }
  });
});
