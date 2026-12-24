import { act, render } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import {
  countCanvasCalls,
  setReducedMotion,
  triggerIntersection,
} from "../../../test/observers.js";
import { STILL, speck } from "../../lib/particle-field.js";
import { Particles } from "./particles.js";

let calls: Map<string, number>;

beforeEach(() => {
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(960);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(480);
  // For the contract too: without a 2D context jsdom says so on the console.
  calls = countCanvasCalls();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

testEffectContract({
  slug: "particles",
  render: (props) => <Particles {...props} />,
  continuous: true,
  decorative: true,
});

const root = () => document.querySelector<HTMLElement>("[data-glowyx-particles]") as HTMLElement;
const inks = () => [...root().querySelectorAll<HTMLElement>("[data-particles-ink]")];
/** What a server sends, as elements. */
const sent = (html = renderToString(<Particles />)) => {
  const page = document.createElement("div");
  page.innerHTML = html;
  return page;
};
/** Its CSS, as the server sends it. */
const css = /<style[^>]*>([\s\S]*?)<\/style>/.exec(renderToString(<Particles />))?.[1] ?? "";
const seen = (onScreen = true) => act(() => triggerIntersection(root(), onScreen));
const pictures = () => calls.get("clearRect") ?? 0;
const gradients = () => calls.get("createRadialGradient") ?? 0;

it("fills its parent from behind, and stays out of forced colours and print", () => {
  render(<Particles />);
  expect(root()).toHaveClass(
    "pointer-events-none",
    "absolute",
    "inset-0",
    "-z-10",
    "overflow-hidden",
    "rounded-[inherit]",
    "forced-colors:hidden",
    "print:hidden",
  );
});

it("sends the light and 36 specks, each in its place", () => {
  const page = sent();
  expect(page.querySelector("[data-particles-light]")).not.toBeNull();
  const places = [...page.querySelectorAll("svg circle")].map(
    (circle) => `${circle.getAttribute("cx")} ${circle.getAttribute("cy")}`,
  );
  const percent = (share: number) => `${(share * 100).toFixed(1)}%`;
  const expected = Array.from({ length: STILL }, (_, i) => {
    const { u, v } = speck(i);
    return `${percent(u)} ${percent(v)}`;
  });
  expect(new Set(places)).toEqual(new Set(expected));
  expect(new Set(expected).size).toBe(36);
});

it("gives the specks and the canvas the same strengths", () => {
  const page = sent();
  const classes = (selector: string) =>
    [...page.querySelectorAll(selector)].map((el) => el.getAttribute("class")).sort();
  expect(classes("svg > g")).toHaveLength(4);
  expect(classes("svg > g")).toEqual(classes("[data-particles-ink]"));
});

it("keeps two of them on a page apart", () => {
  const html = renderToString(
    <>
      <Particles />
      <Particles />
    </>,
  );
  const ids = [...sent(html).querySelectorAll("[id]")].map((el) => el.id);
  expect(ids).toHaveLength(6);
  expect(new Set(ids).size).toBe(6);
  for (const id of ids) expect(id).toMatch(/^[\w-]+$/);
  const named = [...html.matchAll(/url\(#([^)]*)\)/g)].map((match) => match[1]);
  expect(named.length).toBeGreaterThan(0);
  expect(named.filter((id) => !ids.includes(id ?? ""))).toEqual([]);
});

it("gives way to the canvas", () => {
  render(<Particles />);
  expect(root().querySelector("svg")).toBeNull();
  expect(pictures()).toBeGreaterThan(0);
});

it("keeps the server's picture where a canvas can't draw", () => {
  HTMLCanvasElement.prototype.getContext = () => null;
  render(<Particles />);
  expect(root().querySelector("svg")).not.toBeNull();
  seen();
  expect(root().querySelector("svg")).not.toBeNull();
});

it("draws while it is on screen", () => {
  vi.useFakeTimers();
  render(<Particles />);
  seen();
  const before = pictures();
  act(() => vi.advanceTimersByTime(9 * 16));
  expect(pictures()).toBe(before + 4);
});

it.each([
  ["off screen", {}, false, false],
  ["paused", { paused: true }, true, false],
  ["at speed 0", { speed: 0 }, true, false],
  ["under reduced motion", {}, true, true],
])("draws nothing new %s", (_, props, onScreen, calm) => {
  vi.useFakeTimers();
  setReducedMotion(calm);
  render(<Particles {...props} />);
  seen(onScreen);
  const before = pictures();
  expect(before).toBeGreaterThan(0);
  act(() => vi.advanceTimersByTime(2000));
  expect(pictures()).toBe(before);
});

it("freezes when less motion is asked for", () => {
  vi.useFakeTimers();
  render(<Particles />);
  seen();
  act(() => vi.advanceTimersByTime(500));
  const before = pictures();
  act(() => setReducedMotion(true));
  act(() => vi.advanceTimersByTime(1000));
  expect(pictures()).toBeLessThanOrEqual(before + 1);
});

it("looks for another theme twice a second, moving or still", () => {
  vi.useFakeTimers();
  setReducedMotion(true);
  render(<Particles />);
  seen();
  const before = gradients();
  // On the ink itself: no observer reports that, as none reports a new stylesheet.
  const repaint = (colour: string) => {
    const [ink] = inks();
    if (ink) ink.style.color = colour;
  };
  repaint("rgb(1, 2, 3)");
  act(() => vi.advanceTimersByTime(500));
  expect(gradients()).toBe(before + 3);
  seen(false);
  repaint("rgb(4, 5, 6)");
  act(() => vi.advanceTimersByTime(2000));
  expect(gradients()).toBe(before + 3);
  // At once when it comes back.
  seen();
  expect(gradients()).toBe(before + 6);
});

const glows = [1, 2, 3].map((n) => expect.stringContaining(`var(--glow-${n}, `));
it.each([
  ["one colour", ["red"], ["red", "red", "red"]],
  ["two", ["red", "blue"], ["red", "blue", "blue"]],
  ["four", ["red", "blue", "lime", "teal"], ["red", "blue", "lime"]],
  ["none", [], glows],
])("takes %s", (_, colors, expected) => {
  const page = sent(renderToString(<Particles colors={colors} />));
  const styles = [...page.querySelectorAll("[data-particles-ink]")].map((ink) =>
    ink.getAttribute("style")?.replace(/^color:/, ""),
  );
  expect(styles.slice(1)).toEqual(expected);
  expect(
    page
      .querySelector<HTMLElement>("[data-glowyx-particles]")
      ?.style.getPropertyValue("--glowyx-particles-1"),
  ).toEqual(expected[0]);
});

it("draws new colours at once", () => {
  setReducedMotion(true);
  const { rerender } = render(<Particles />);
  const before = gradients();
  rerender(<Particles colors={["rgb(1, 2, 3)"]} />);
  expect(gradients()).toBe(before + 3);
});

it("draws a new density at once, and takes 0 for 1", () => {
  setReducedMotion(true);
  const { rerender } = render(<Particles />);
  /** Circles in the picture that the new density brings. */
  const circlesAt = (density: number) => {
    const before = [pictures(), calls.get("arc") ?? 0] as const;
    rerender(<Particles density={density} />);
    expect(pictures()).toBe(before[0] + 1);
    return (calls.get("arc") ?? 0) - before[1];
  };
  const twice = circlesAt(2);
  const once = circlesAt(1);
  expect(twice).toBeGreaterThan(once);
  expect(once).toBe(229);
  circlesAt(2);
  expect(circlesAt(0)).toBe(once);
});

it("fades the specks behind text, unless it is told not to", () => {
  const { rerender } = render(<Particles />);
  expect(root()).toHaveAttribute("data-quiet");
  rerender(<Particles quiet={false} />);
  expect(root()).not.toHaveAttribute("data-quiet");
  const masks = css.match(/(-webkit-)?mask-image:/g);
  expect(masks).toEqual(["-webkit-mask-image:", "mask-image:"]);
});

it("listens once in StrictMode", () => {
  const added = vi.spyOn(window, "addEventListener");
  const removed = vi.spyOn(window, "removeEventListener");
  render(
    <StrictMode>
      <Particles />
    </StrictMode>,
  );
  for (const type of ["scroll", "resize"]) {
    const times = (spy: typeof added | typeof removed) =>
      spy.mock.calls.filter(([name]) => name === type).length;
    expect(times(added) - times(removed), type).toBe(1);
  }
});
