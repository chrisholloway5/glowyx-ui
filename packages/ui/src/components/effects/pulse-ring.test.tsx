import { act, fireEvent, render } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setAnimations, triggerIntersection, triggerResize } from "../../../test/observers.js";
import { MotionScopeContext } from "../../hooks/use-motion-scope.js";
import { PulseRing, type PulseRingProps } from "./pulse-ring.js";

testEffectContract({
  slug: "pulse-ring",
  render: (props) => (
    <PulseRing {...props}>
      <button type="button">Answer</button>
    </PulseRing>
  ),
  continuous: true,
});

const NAME = "glowyx-pulse-ring-leave";
const updateTiming = vi.fn();
/** An animation of a ring, as `getAnimations()` finds it. */
const ring = (currentIteration: number | null, playState: AnimationPlayState = "running") =>
  ({
    animationName: NAME,
    playState,
    effect: { getComputedTiming: () => ({ currentIteration }), updateTiming },
  }) as unknown as CSSAnimation;

const bell = (props: PulseRingProps = {}, corner = "12px") => (
  <PulseRing data-testid="root" {...props}>
    <button type="button" style={{ borderTopLeftRadius: corner }}>
      Bell
    </button>
  </PulseRing>
);

function show(props: PulseRingProps = {}, corner?: string) {
  const { container, rerender } = render(bell(props, corner));
  const root = () => container.querySelector("[data-glowyx-pulse-ring]") as HTMLElement;
  return {
    root,
    lines: () => [...root().querySelectorAll<SVGElement>("[data-pulse-ring-line]")],
    svg: () => root().querySelector("svg"),
    variable: (name: string) => root().style.getPropertyValue(`--glowyx-pulse-ring-${name}`),
    set: (next: PulseRingProps) => rerender(bell(next)),
    /** The browser says that a ring has ended. */
    end: () => {
      const last = root().querySelector("[data-pulse-ring-line]:last-child") as Element;
      fireEvent(
        last,
        Object.assign(new Event("animationend", { bubbles: true }), { animationName: NAME }),
      );
    },
  };
}

describe("PulseRing", () => {
  beforeEach(() => {
    updateTiming.mockClear();
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(120);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(40);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    ["12px", "12px"],
    ["9999px", "20px"],
    ["50%", "20px"],
    ["10%", "4px"],
    ["", "0px"],
  ])("takes the child's corners: %s", (corner, radius) => {
    expect(show({}, corner).variable("radius")).toBe(radius);
  });

  it("follows corners that change with the size", () => {
    const { root, variable } = show();
    root().querySelector("button")?.style.setProperty("border-top-left-radius", "6px");
    act(() => triggerResize(root()));
    expect(variable("radius")).toBe("6px");
  });

  it("draws nothing on the server, where the corners aren't known", () => {
    const html = renderToString(bell());
    expect(html).toContain("Bell");
    expect(html).not.toContain("<svg");
  });

  it("draws one to four rings, that leave within 0.45 seconds", () => {
    const { lines, set } = show();
    const delays = () =>
      lines().map((one) => one.style.getPropertyValue("--glowyx-pulse-ring-delay"));
    expect(delays()).toEqual(["0s", "0.45s"]);
    set({ rings: 4 });
    expect(delays()).toEqual(["0s", "0.15s", "0.3s", "0.45s"]);
    set({ rings: 1 });
    expect(delays()).toEqual(["0s"]);
    set({ rings: 40 });
    expect(lines()).toHaveLength(4);
    set({ rings: Number.NaN });
    expect(lines()).toHaveLength(2);
  });

  it("starts anew with another number of rings, or a new one would be out of step", () => {
    const { svg, set } = show();
    const first = svg();
    set({ distance: 20 });
    expect(svg()).toBe(first);
    set({ rings: 3 });
    expect(svg()).not.toBe(first);
  });

  it.each([
    [undefined, "infinite"],
    [3, "3"],
    [0, "1"],
    [Number.NaN, "infinite"],
  ])("pulses as often as repeat says: %s", (repeat, said) => {
    expect(show({ repeat }).variable("repeat")).toBe(said);
  });

  it("is faster with speed, and holds distance in its range", () => {
    const { variable, set } = show({ speed: 2, distance: 1000 });
    expect(variable("period")).toBe("0.75s");
    expect(variable("distance")).toBe("100px");
    set({ distance: Number.NaN, color: "tomato" });
    expect(variable("distance")).toBe("10px");
    expect(variable("color")).toBe("tomato");
  });

  it("is gone after its last pulse, and not before", () => {
    setAnimations([ring(2, "finished"), ring(2)]);
    const { svg, end, set } = show({ repeat: 3 });
    end();
    expect(svg()).not.toBeNull();
    setAnimations([ring(2, "finished"), ring(2, "finished")]);
    end();
    expect(svg()).toBeNull();
    set({ repeat: 3, distance: 12 });
    expect(svg()).toBeNull();
  });

  it("lets the ring under way finish when it isn't active any more, and starts anew after", () => {
    setAnimations([ring(4), ring(3), { animationName: "spin", playState: "running" }]);
    const { svg, end, set } = show();
    const first = svg();
    set({ active: false });
    expect(updateTiming.mock.calls).toEqual([[{ iterations: 5 }], [{ iterations: 4 }]]);
    expect(svg()).toBe(first);
    // Asked for again in the meantime: the old rings finish, and new ones follow.
    set({ active: true });
    expect(svg()).toBe(first);
    setAnimations([]);
    end();
    expect(svg()).not.toBeNull();
    expect(svg()).not.toBe(first);
    set({ active: false });
    expect(svg()).toBeNull();
    set({ active: true });
    expect(svg()).not.toBeNull();
  });

  it("starts without rings when it isn't active, in StrictMode too", () => {
    const { container } = render(<StrictMode>{bell({ active: false })}</StrictMode>);
    expect(container.querySelector("svg")).toBeNull();
  });

  it("stops with the part of the page it is in", () => {
    const { container } = render(
      <MotionScopeContext.Provider value={{ paused: true, setPaused() {} }}>
        {bell()}
      </MotionScopeContext.Provider>,
    );
    const root = container.firstElementChild as Element;
    act(() => triggerIntersection(root, true));
    expect(root).toHaveAttribute("data-paused", "asked");
  });
});
