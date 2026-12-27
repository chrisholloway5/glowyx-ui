import { act, render, renderHook, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseSmoothTextOptions, useSmoothText } from "./use-smooth-text.js";

const words = "The kiln cools for a day before anybody opens the door. ";
const family = "\u{1f469}\u{1f3fd}\u200d\u{1f469}\u{1f3fd}\u200d\u{1f467}\u{1f3fd}";

function setup(first: string, options: UseSmoothTextOptions = { streaming: true }) {
  const seen: string[] = [];
  const hook = renderHook(
    (props: { full: string } & UseSmoothTextOptions) => {
      const answer = useSmoothText(props.full, props);
      seen.push(answer.text);
      return answer;
    },
    { initialProps: { full: first, ...options } },
  );
  return { ...hook, seen, text: () => hook.result.current.text };
}

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
/** A frame may pass before what is due is drawn. */
const FRAME = 17;

function setHidden(hidden: boolean) {
  Object.defineProperty(document, "visibilityState", {
    value: hidden ? "hidden" : "visible",
    configurable: true,
  });
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

function reduceMotion() {
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener() {},
    removeEventListener() {},
  }));
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  Reflect.deleteProperty(document, "visibilityState");
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

/** Takes 25 ms to draw, and a frame has 17. */
function Slow({ text, streaming }: { text: string; streaming: boolean }) {
  const answer = useSmoothText(text, { streaming });
  const until = performance.now() + 25;
  while (performance.now() < until);
  return <p data-done={answer.done}>{answer.text}</p>;
}

function Answer({ streaming }: { streaming: boolean }) {
  const { text, done } = useSmoothText(words, { streaming });
  return (
    <p>
      {text}
      {String(done)}
    </p>
  );
}

describe("useSmoothText", () => {
  it("draws a text whole on the first render and on a server, finished or not", () => {
    const { seen, result } = setup(words, {});
    expect(seen).toEqual([words]);
    expect(result.current).toEqual({ text: words, done: true });
    expect(vi.getTimerCount()).toBe(0);
    expect(renderToString(<Answer streaming={false} />)).toContain(words);
    expect(renderToString(<Answer streaming />)).toContain(words);
  });

  it("spreads a lump over the lag, evenly", () => {
    const { rerender, text, result } = setup("");
    const lump = words.repeat(4);
    rerender({ full: lump, streaming: true });
    expect(text()).toBe("");
    wait(125);
    expect(text().length / lump.length).toBeGreaterThan(0.4);
    expect(text().length / lump.length).toBeLessThan(0.6);
    expect(lump.startsWith(text())).toBe(true);
    wait(125 + FRAME);
    expect(text()).toBe(lump);
    expect(result.current.done).toBe(false);
    // Nothing waits, so no frame is asked for.
    expect(vi.getTimerCount()).toBe(0);
  });

  it("is never further behind than the lag, whatever comes in between", () => {
    const { rerender, text } = setup("", { streaming: true, lag: 200 });
    const came: { length: number; at: number }[] = [];
    let full = "";
    for (let i = 0; i < 40; i++) {
      full += words.repeat(i % 7 === 0 ? 5 : 1).slice(0, i % 7 === 0 ? 260 : 3);
      rerender({ full, streaming: true, lag: 200 });
      came.push({ length: full.length, at: performance.now() });
      wait(30);
      const due = came.filter(({ at }) => at + 200 + FRAME <= performance.now()).at(-1);
      expect(text().length).toBeGreaterThanOrEqual(due?.length ?? 0);
    }
  });

  it("brings the rest within the lag when it ends, also what came with the end", () => {
    const { rerender, text, result } = setup("The");
    rerender({ full: words, streaming: false });
    expect(result.current).toEqual({ text: "The", done: false });
    wait(100);
    expect(text().length).toBeGreaterThan(3);
    expect(text().length).toBeLessThan(words.length);
    wait(150 + FRAME);
    expect(result.current).toEqual({ text: words, done: true });
  });

  it.each([
    ["with Intl.Segmenter", true],
    ["without it", false],
  ])("cuts between characters only, %s", (_, has) => {
    if (!has) vi.stubGlobal("Intl", { ...Intl, Segmenter: undefined });
    const signs = [family, "e\u0301", "\u{1f1e9}\u{1f1ea}", "n", "\u2764\ufe0f", "\u{1f44d}"];
    const all = [...signs, ...signs, ...signs, ...signs];
    const ends = new Set(all.map((_, i) => all.slice(0, i).join("")));
    ends.add(all.join(""));
    const { rerender, seen, text } = setup("");
    rerender({ full: all.join(""), streaming: true });
    // One frame at a time: React draws once for each act.
    for (let i = 0; i < 18; i++) wait(FRAME);
    expect(text()).toBe(all.join(""));
    expect(new Set(seen).size).toBeGreaterThan(8);
    for (const one of seen) expect(ends).toContain(one);
  });

  it("holds back half an emoji whose other half is still to come", () => {
    const { rerender, text } = setup("");
    rerender({ full: "Yes \ud83d", streaming: true });
    wait(300);
    expect(text()).toBe("Yes ");
    rerender({ full: "Yes \ud83d\udc4d", streaming: true });
    wait(300);
    expect(text()).toBe("Yes \u{1f44d}");
  });

  it("shows a replaced text at once and whole, and goes on from there", () => {
    const { rerender, seen, text, result } = setup("");
    rerender({ full: words, streaming: true });
    wait(100);
    seen.length = 0;
    rerender({ full: "Another answer", streaming: true });
    expect(seen.at(-1)).toBe("Another answer");
    rerender({ full: `Another answer ${words}`, streaming: true });
    expect(text()).toBe("Another answer");
    wait(100);
    expect(text().length).toBeGreaterThan("Another answer".length);
    expect(text().length).toBeLessThan("Another answer".length + words.length);
    rerender({ full: "", streaming: false });
    expect(result.current).toEqual({ text: "", done: true });
  });

  it("shows an edit of a finished text at once, also one that only adds to it", () => {
    const { rerender, text } = setup("The kiln", {});
    rerender({ full: words });
    expect(text()).toBe(words);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("jumps to the end in a hidden tab, and hands on what comes there", () => {
    const { rerender, text } = setup("");
    rerender({ full: words, streaming: true });
    wait(50);
    setHidden(true);
    expect(text()).toBe(words);
    rerender({ full: words + words, streaming: true });
    expect(text()).toBe(words + words);
    setHidden(false);
    rerender({ full: words.repeat(3), streaming: true });
    expect(text()).toBe(words + words);
  });

  it("hands the text through with reduced motion, and with smooth={false}", () => {
    const plain = setup("", { streaming: true, smooth: false });
    plain.rerender({ full: words, streaming: true, smooth: false });
    expect(plain.text()).toBe(words);
    reduceMotion();
    const calm = setup("");
    calm.rerender({ full: words, streaming: true });
    expect(calm.text()).toBe(words);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("cancels its frame when it goes, and works in StrictMode", () => {
    const { result, rerender, unmount } = renderHook(
      ({ full }) => useSmoothText(full, { streaming: true }),
      { initialProps: { full: "" }, wrapper: StrictMode },
    );
    rerender({ full: words });
    wait(100);
    expect(result.current.text.length).toBeGreaterThan(0);
    expect(result.current.text.length).toBeLessThan(words.length);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("keeps its time on a page that takes longer to draw than a frame", { retry: 2 }, async () => {
    vi.useRealTimers();
    const whole = words.repeat(8);
    const { container, rerender } = render(<Slow text="The" streaming />);
    const start = performance.now();
    rerender(<Slow text={whole} streaming={false} />);
    await waitFor(() => expect(container.querySelector("[data-done=true]")).not.toBeNull(), {
      timeout: 5000,
      interval: 5,
    });
    // 0.3 s. It took 1.8 while each late drawing began the wait anew.
    expect(performance.now() - start).toBeLessThan(1000);
    expect(container.textContent).toBe(whole);
  });
});
