import { act, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useBreakpoint } from "../src/hooks/use-breakpoint.js";
import { useKeyboardInset } from "../src/hooks/use-keyboard-inset.js";
import { useMediaQuery } from "../src/hooks/use-media-query.js";
import { useWakeLock } from "../src/hooks/use-wake-lock.js";

// React 18 forgets a change from outside that it sees in a render that sets state, and then takes the way
// back for no change, unless the function that reads is a new one each time, as in useStore. CI runs these
// tests on React 18 too, and only there they can fail.

let matches: boolean;
let tellMedia: Set<() => void>;
let view: EventTarget & { height: number; offsetTop: number; scale: number };
let lock: EventTarget & { released: boolean; release: () => Promise<void> };

beforeEach(() => {
  matches = false;
  tellMedia = new Set();
  view = Object.assign(new EventTarget(), { height: 800, offsetTop: 0, scale: 1 });
  lock = Object.assign(new EventTarget(), { released: false, release: async () => {} });
  vi.stubGlobal("matchMedia", (media: string) => ({
    get matches() {
      return matches;
    },
    media,
    addEventListener: (_: string, listener: () => void) => tellMedia.add(listener),
    removeEventListener: (_: string, listener: () => void) => tellMedia.delete(listener),
  }));
  vi.stubGlobal("visualViewport", view);
  vi.stubGlobal("innerHeight", 800);
  vi.stubGlobal("innerWidth", 390);
  Object.defineProperty(navigator, "wakeLock", {
    value: { request: async () => lock },
    configurable: true,
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "wakeLock");
});

const media = (now: boolean) => {
  matches = now;
  act(() => {
    for (const listener of [...tellMedia]) listener();
  });
};
const keyboard = (height: number) => {
  view.height = height;
  view.dispatchEvent(new Event("resize"));
  act(() => void vi.advanceTimersByTime(20));
};

function Shows({ use }: { use: () => unknown }) {
  const now = String(use());
  const [before, setBefore] = useState(now);
  if (before !== now) setBefore(now);
  return (
    <>
      <output>{now}</output>
      <input />
    </>
  );
}
const said = () => screen.getByRole("status").textContent;

it.each([
  ["useMediaQuery", () => useMediaQuery("(min-width: 48rem)")],
  ["useBreakpoint", () => useBreakpoint()],
])("%s sees the way back where a render sets state", (_, use) => {
  render(<Shows use={use} />);
  const first = said();
  media(true);
  expect(said()).not.toBe(first);
  media(false);
  expect(said()).toBe(first);
});

it("useKeyboardInset sees the way back where a render sets state", () => {
  vi.useFakeTimers();
  render(<Shows use={() => useKeyboardInset().open} />);
  act(() => screen.getByRole("textbox").focus());
  keyboard(450);
  expect(said()).toBe("true");
  keyboard(800);
  expect(said()).toBe("false");
});

it("useWakeLock sees the way back where a render sets state", async () => {
  await act(async () => void render(<Shows use={() => useWakeLock(true).active} />));
  expect(said()).toBe("true");
  await act(async () => {
    lock.released = true;
    lock.dispatchEvent(new Event("release"));
  });
  expect(said()).toBe("false");
});
