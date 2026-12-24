// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { scenes } from "../generated/plays";
import { items } from "../lists/items.ts";
import { PieceTile } from "./piece-tile";
import { PlayOnPoint } from "./play-on-point";

vi.mock("next/navigation", () => ({ usePathname: () => "/docs/components/" }));
vi.mock("../generated/plays", () => ({
  scenes: { aurora: { load: async () => ({ default: () => <b>light</b> }), fills: true } },
}));

const tiles = (
  <PlayOnPoint>
    <ul>
      <PieceTile id="aurora" href="/a/" title="Aurora" picture={<i />} plays />
      <PieceTile id="button" href="/b/" title="Button" picture={<i />} />
    </ul>
  </PlayOnPoint>
);
const scene = () => document.querySelector<HTMLElement>("[data-scene]");
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const point = (at: Element, pointerType = "mouse") => {
  const event = new MouseEvent("pointerover", { bubbles: true });
  Object.defineProperty(event, "pointerType", { value: pointerType });
  fireEvent(at, event);
};

beforeEach(() => {
  vi.useFakeTimers();
  // jsdom has no answer to a media query.
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  delete document.documentElement.dataset.motion;
});

it("plays a moving piece over its picture while the mouse rests on it, out of reach of the keyboard", async () => {
  const { getByText } = render(tiles);
  point(getByText("Aurora"));
  expect(scene()).toBeNull();
  await wait(300);
  expect(scene()?.textContent).toBe("light");
  expect(scene()?.closest(".plate")).not.toBeNull();
  expect(scene()?.hasAttribute("inert")).toBe(true);
  point(getByText("Button"));
  await wait(300);
  expect(scene()).toBeNull();
});

it("starts nothing for a pointer on its way, for a finger, or for whoever has paused motion", async () => {
  const { getByText, unmount } = render(tiles);
  point(getByText("Aurora"));
  await wait(50);
  point(getByText("Button"));
  await wait(300);
  expect(scene()).toBeNull();
  point(getByText("Aurora"), "touch");
  await wait(300);
  expect(scene()).toBeNull();
  unmount();

  document.documentElement.dataset.motion = "off";
  const again = render(tiles);
  point(again.getByText("Aurora"));
  await wait(300);
  expect(scene()).toBeNull();
});

it("knows the example of every piece that moves by itself", async () => {
  const actual = await vi.importActual<{ scenes: typeof scenes }>("../generated/plays");
  const { plays } = await import("../content/plays.ts");
  const moving = items.filter(plays).map(({ id }) => id);
  expect(moving.length).toBeGreaterThan(10);
  expect(Object.keys(actual.scenes).sort()).toEqual(moving.sort());
});
