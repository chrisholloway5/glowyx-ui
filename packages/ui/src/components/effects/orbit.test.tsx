import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setAnimations, setReducedMotion, triggerIntersection } from "../../../test/observers.js";
import { MotionScopeContext } from "../../hooks/use-motion-scope.js";
import { Orbit, OrbitItem, type OrbitProps, OrbitRing, type OrbitRingProps } from "./orbit.js";

testEffectContract({
  slug: "orbit",
  render: (props) => (
    <Orbit {...props}>
      <p>Glowyx</p>
      <OrbitRing aria-label="Tools">
        <OrbitItem>One</OrbitItem>
        <OrbitItem>Two</OrbitItem>
      </OrbitRing>
    </Orbit>
  ),
  continuous: true,
});

const names = ["One", "Two", "Three", "Four"];
const orbit = (ring: OrbitRingProps = {}, root: OrbitProps = {}, items = names) => (
  <Orbit data-testid="root" {...root}>
    <OrbitRing data-testid="ring" {...ring}>
      {items.map((name) => (
        <OrbitItem key={name} render={<a href={`#${name}`}>{name}</a>} />
      ))}
    </OrbitRing>
  </Orbit>
);
const root = () => screen.getByTestId("root");
const ring = () => screen.getByTestId("ring");
const value = (el: Element, name: string) =>
  (el as HTMLElement).style.getPropertyValue(`--glowyx-orbit-${name}`);
const each = (name: string) =>
  [...ring().querySelectorAll("[data-orbit-place]")].map((place) => value(place, name));
const clock = (animationName: string, currentTime = 0) =>
  ({ animationName, currentTime, playbackRate: 1 }) as CSSAnimation;

describe("Orbit", () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance", "setTimeout"],
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
  const pass = (ms: number) =>
    act(() => {
      for (let at = 0; at < ms; at += 16) vi.advanceTimersByTime(16);
    });

  it("spreads its items evenly from the top clockwise, in the server's HTML already", () => {
    const html = renderToString(orbit());
    for (const at of ["0deg", "90deg", "180deg", "270deg"]) {
      expect(html).toContain(`--glowyx-orbit-at:${at}`);
    }
    render(orbit({ start: 45 }));
    expect(each("at")).toEqual(["45deg", "135deg", "225deg", "315deg"]);
    expect(screen.getAllByRole("listitem").map((one) => one.textContent)).toEqual(names);
  });

  it("is a bare circle without items, and one item goes round alone", () => {
    const { rerender } = render(orbit({}, {}, []));
    expect(screen.queryByRole("list")).toBeNull();
    expect(ring()).toHaveAttribute("aria-hidden", "true");
    expect(ring()).toBeEmptyDOMElement();
    rerender(orbit({}, {}, ["One"]));
    expect(screen.getByRole("list")).toBe(ring());
    expect(each("at")).toEqual(["0deg"]);
  });

  it("swings a fan as far as its arc, from the middle", () => {
    render(orbit({ start: 90, arc: 180 }));
    expect(each("at")).toEqual(["112.5deg", "157.5deg", "202.5deg", "247.5deg"]);
    expect(value(ring(), "swing")).toBe("22.5deg");
    expect(value(ring(), "path")).toContain("glowyx-orbit-swing");
    expect(value(ring(), "lag")).toContain("-0.5");
  });

  it("turns the items back by what the ring turns, either way round", () => {
    const { rerender } = render(orbit());
    expect([value(ring(), "way"), value(ring(), "back")]).toEqual(["normal", "reverse"]);
    rerender(orbit({ reverse: true }));
    expect([value(ring(), "way"), value(ring(), "back")]).toEqual(["reverse", "normal"]);
    rerender(orbit({ arc: 90 }));
    expect([value(ring(), "way"), value(ring(), "back")]).toEqual([
      "alternate",
      "alternate-reverse",
    ]);
  });

  it("puts what is on the upper half behind the middle, and draws it smaller", () => {
    render(orbit({}, { depth: true }));
    expect(root()).toHaveAttribute("data-depth");
    expect(each("layer")).toEqual(["-1", "-1", "1", "-1"]);
    expect(each("near")).toEqual(["0.82", "0.91", "1", "0.91"]);
  });

  it.each([
    [{ radius: 5, itemSize: 1000 }, "1", "min(200px,20cqi)"],
    [{ radius: -1, itemSize: 1 }, "0", "min(16px,20cqi)"],
    [{ radius: Number.NaN, itemSize: Number.NaN }, "1", "min(48px,20cqi)"],
  ])("holds its sizes in their range: %o", (props, radius, size) => {
    render(orbit(props));
    expect(value(ring(), "radius")).toBe(radius);
    expect(value(ring(), "size")).toBe(size);
  });

  it("holds one ring still with a speed of 0", () => {
    render(orbit({ speed: 0 }));
    expect(ring()).toHaveAttribute("data-orbit-still");
    act(() => triggerIntersection(root(), true));
    expect(root()).not.toHaveAttribute("data-paused");
  });

  it("keeps everything in its place when the speed changes", () => {
    const turn = clock("glowyx-orbit-turn", 12_000);
    const other = clock("spin", 12_000);
    setAnimations([turn, other]);
    const { rerender } = render(orbit());
    rerender(orbit({ speed: 2 }));
    expect(value(ring(), "time")).toBe("calc(15s/var(--glowyx-orbit-rate,1))");
    expect(turn.currentTime).toBe(6000);
    rerender(orbit({ speed: 2 }, { speed: 3 }));
    expect(turn.currentTime).toBeCloseTo(2000);
    expect(other.currentTime).toBe(12_000);
  });

  it("lets an item that comes later run with the others", () => {
    const [old, late] = [clock("glowyx-orbit-turn", 9000), clock("glowyx-orbit-turn", 0)];
    old.playbackRate = 0.4;
    const { rerender } = render(orbit());
    setAnimations([late, old]);
    rerender(orbit({}, {}, [...names, "Five"]));
    expect(late).toMatchObject({ currentTime: 9000, playbackRate: 0.4 });
    expect(each("at")).toEqual(["0deg", "72deg", "144deg", "216deg", "288deg"]);
  });

  it("glides to rest under a mouse and goes on after it, but not for a finger", () => {
    const turn = clock("glowyx-orbit-turn");
    setAnimations([turn]);
    render(orbit());
    act(() => triggerIntersection(root(), true));
    fireEvent.pointerEnter(root(), { pointerType: "touch" });
    pass(400);
    expect(turn.playbackRate).toBe(1);
    fireEvent.pointerEnter(root(), { pointerType: "mouse" });
    pass(100);
    expect(turn.playbackRate).toBeLessThan(1);
    expect(root()).not.toHaveAttribute("data-paused");
    pass(250);
    expect(root()).toHaveAttribute("data-paused", "");
    expect(vi.getTimerCount()).toBe(0);
    fireEvent.pointerLeave(root(), { pointerType: "mouse" });
    expect(root()).not.toHaveAttribute("data-paused");
    pass(350);
    expect(turn.playbackRate).toBe(1);
  });

  it("rests while the keyboard is in it, and goes on when its item is taken away", () => {
    const { rerender } = render(orbit());
    act(() => triggerIntersection(root(), true));
    act(() => screen.getByRole("link", { name: "Four" }).focus());
    pass(400);
    expect(root()).toHaveAttribute("data-paused", "");
    rerender(orbit({}, {}, names.slice(0, 3)));
    pass(400);
    expect(root()).not.toHaveAttribute("data-paused");
  });

  it("asks for no frames with reduced motion", () => {
    setReducedMotion(true);
    render(orbit());
    act(() => triggerIntersection(root(), true));
    fireEvent.pointerEnter(root(), { pointerType: "mouse" });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("stops with the part of the page it is in", () => {
    render(
      <MotionScopeContext.Provider value={{ paused: true, setPaused() {} }}>
        {orbit()}
      </MotionScopeContext.Provider>,
    );
    act(() => triggerIntersection(root(), true));
    expect(root()).toHaveAttribute("data-paused", "asked");
  });
});
