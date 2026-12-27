import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { coverEdge } from "./cover-edge.js";

const covered = () => document.documentElement.style.getPropertyValue("--glowyx-covered-bottom");

/** A bar of 60px whose lower edge is so far above that of the window. */
function barAt(free: number, stop = "0px") {
  const bar = document.body.appendChild(document.createElement("div"));
  bar.style.bottom = stop;
  const place = { free };
  bar.getBoundingClientRect = () => new DOMRect(0, innerHeight - place.free - 60, 300, 60);
  return { bar, place };
}
const frame = () => vi.advanceTimersByTime(20);
const scroll = () => {
  window.dispatchEvent(new Event("scroll"));
  frame();
};

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
});

it("tells the page how much a bar covers, for as long as it stands at the edge", () => {
  const { bar, place } = barAt(0);
  const stop = coverEdge(bar);
  frame();
  expect(covered()).toBe("60px");
  // On its way up with the page, and there is no room for a message beneath it yet.
  place.free = 50;
  scroll();
  expect(covered()).toBe("110px");
  place.free = 200;
  scroll();
  expect(covered()).toBe("");
  place.free = 0;
  scroll();
  expect(covered()).toBe("60px");
  stop();
  expect(covered()).toBe("");
});

it("counts from where the bar sticks, which may be above other bars", () => {
  const stop = coverEdge(barAt(180, "180px").bar);
  frame();
  expect(covered()).toBe("240px");
  stop();
});

it("takes the highest of several bars", () => {
  const stops = [coverEdge(barAt(0).bar), coverEdge(barAt(16, "16px").bar)];
  frame();
  expect(covered()).toBe("76px");
  stops[1]?.();
  expect(covered()).toBe("60px");
  stops[0]?.();
  expect(document.documentElement.getAttribute("style") ?? "").toBe("");
});

it("leaves out a bar below the window's end, and one that isn't drawn", () => {
  const below = barAt(-100);
  const hidden = barAt(0);
  hidden.bar.getBoundingClientRect = () => new DOMRect();
  const stops = [below, hidden].map(({ bar }) => coverEdge(bar));
  frame();
  expect(covered()).toBe("");
  for (const stop of stops) stop();
});
