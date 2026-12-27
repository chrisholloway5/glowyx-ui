import { render } from "@testing-library/react";
import { createRef, type FC } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import {
  BatteryLevelIcon,
  type BatteryLevelIconProps,
  type LevelIconOwnProps,
  SignalLevelIcon,
  type SignalLevelIconProps,
  WifiLevelIcon,
  type WifiLevelIconProps,
} from "./level-icons.js";

const part = (name: string) => document.querySelector(`[data-slot$=level-icon${name}]`);
const parts = (name: string) =>
  Array.from(document.querySelectorAll(`[data-slot$=level-icon${name}]`));
const shows = (element: Element) => !element.classList.contains("opacity-0");
const root = () => part("") as SVGSVGElement;

/** How far the battery is filled, of the room it has. */
const filled = () => {
  const width = (one: Element) => Number.parseFloat((one as SVGElement).style.width);
  return width(part("-fill") as Element) / 12;
};
/** The mark that lies over the battery, or stands beside the bars. */
const mark = () =>
  ["bolt", "warning", "unknown"].filter((name) => parts(`-${name}`).some(shows)).join();
/** Which bars are lit, from the smallest to the largest. */
const lit = () =>
  parts("-bar")
    .map((bar) => (bar.classList.contains("opacity-25") ? "0" : "1"))
    .join("");
const struck = () => part("-slash")?.classList.contains("[stroke-dashoffset:0px]");

const signals: [string, FC<WifiLevelIconProps | SignalLevelIconProps>, number][] = [
  ["WifiLevelIcon", WifiLevelIcon as never, 3],
  ["SignalLevelIcon", SignalLevelIcon as never, 4],
];
/** Each icon, and what it shows of a half. */
const all: [string, FC<LevelIconOwnProps & { id?: string }>, () => unknown, unknown][] = [
  ["BatteryLevelIcon", BatteryLevelIcon, () => filled(), 0.5],
  ["WifiLevelIcon", WifiLevelIcon, () => lit(), "110"],
  ["SignalLevelIcon", SignalLevelIcon, () => lit(), "1100"],
];

/** What a server wrote is put into the page by hand, so nobody else takes it away. */
afterEach(() => {
  document.body.innerHTML = "";
});

describe("BatteryLevelIcon", () => {
  it("fills without steps", () => {
    const { rerender } = render(<BatteryLevelIcon level={0.5} />);
    expect(filled()).toBeCloseTo(0.5);
    rerender(<BatteryLevelIcon level={0.51} />);
    expect(filled()).toBeCloseTo(0.51);
    rerender(<BatteryLevelIcon level={1} />);
    expect(filled()).toBe(1);
    rerender(<BatteryLevelIcon level={0} />);
    expect(filled()).toBe(0);
  });

  it("shows a sliver for any level above nothing, and a gap for any below full", () => {
    const { rerender } = render(<BatteryLevelIcon level={0.001} />);
    expect(filled()).toBeGreaterThan(0.1);
    rerender(<BatteryLevelIcon level={0.999} />);
    expect(filled()).toBeLessThan(0.9);
  });

  it("cuts what is out of range", () => {
    const { rerender } = render(<BatteryLevelIcon level={7} />);
    expect(filled()).toBe(1);
    rerender(<BatteryLevelIcon level={-7} />);
    expect(filled()).toBe(0);
    expect(mark()).toBe("warning");
  });

  it("warns by a mark and not only by a colour, from the level it is told", () => {
    const { rerender } = render(<BatteryLevelIcon level={0.2} />);
    const warns = () => [mark(), root().hasAttribute("data-low")];
    expect(warns()).toEqual(["warning", true]);
    expect(part("-fill")).toHaveClass("text-destructive", "forced-colors:text-inherit");
    rerender(<BatteryLevelIcon level={0.21} />);
    expect(warns()).toEqual(["", false]);
    expect(part("-fill")).not.toHaveClass("text-destructive");
    rerender(<BatteryLevelIcon level={0.21} low={0.3} />);
    expect(warns()).toEqual(["warning", true]);
    rerender(<BatteryLevelIcon level={0} low={0} />);
    expect(warns()).toEqual(["", false]);
  });

  it("lays a bolt over what it holds while it charges, and warns of nothing then", () => {
    const { rerender } = render(<BatteryLevelIcon level={0.1} charging />);
    expect(mark()).toBe("bolt");
    expect(root()).toHaveAttribute("data-charging");
    expect(root()).not.toHaveAttribute("data-low");
    expect(filled()).toBeGreaterThan(0.1);
    // Many devices tell that they charge, but not how far they are.
    rerender(<BatteryLevelIcon charging />);
    expect(mark()).toBe("bolt");
    expect(root()).toHaveAttribute("data-unknown");
    const unknown = root().innerHTML;
    rerender(<BatteryLevelIcon charging level={0} />);
    expect(root().innerHTML).not.toBe(unknown);
  });

  it("stands upright without turning its marks", () => {
    render(<BatteryLevelIcon level={0.1} orientation="vertical" />);
    const turned = part("-fill")?.closest("[transform]");
    expect(turned).toHaveAttribute("transform", "rotate(-90 12 12)");
    for (const one of parts("-warning")) expect(one.closest("[transform]")).toBeNull();
    expect(root()).not.toHaveAttribute("orientation");
  });
});

describe.each(signals)("%s", (_, Icon, count) => {
  it("lights its bars one by one", () => {
    const { rerender } = render(<Icon level={0} />);
    expect(lit()).toBe("0".repeat(count));
    for (let bars = 1; bars <= count; bars++) {
      const some = "1".repeat(bars) + "0".repeat(count - bars);
      // The smallest and the largest level that light so many.
      for (const level of [(bars - 1) / count + 0.001, bars / count]) {
        rerender(<Icon level={level} />);
        expect(lit(), String(level)).toBe(some);
      }
    }
    rerender(<Icon level={9} />);
    expect(lit()).toBe("1".repeat(count));
    rerender(<Icon level={-9} />);
    expect(lit()).toBe("0".repeat(count));
  });

  it("is struck through when off, whatever the level", () => {
    const { rerender } = render(<Icon level={0.1} />);
    expect(struck()).toBe(false);
    rerender(<Icon level={0.1} off />);
    expect(struck()).toBe(true);
    expect(root()).toHaveAttribute("data-off");
    const some = root().innerHTML;
    for (const level of [0, 1, null, Number.NaN]) {
      rerender(<Icon level={level} off searching={undefined} />);
      expect(root().innerHTML).toBe(some);
    }
  });

  it("lets the bars light up in turn while it searches, and then shows the level", () => {
    const { rerender, container } = render(<Icon level={0.01} searching />);
    const search = part("-search") as Element;
    const waves = Array.from(search.children) as SVGElement[];
    const plays = () => new Set(waves.map((wave) => wave.style.animationPlayState));
    expect(shows(search)).toBe(true);
    expect(waves).toHaveLength(count);
    expect(plays()).toEqual(new Set(["running"]));
    expect(lit()).toBe("0".repeat(count));
    expect(mark()).toBe("");
    const before = Array.from(container.querySelectorAll("*"));
    rerender(<Icon level={0.01} searching={false} />);
    // Held and faded out, not taken away: what loses its animation jumps.
    expect(Array.from(container.querySelectorAll("*"))).toEqual(before);
    expect(shows(search)).toBe(false);
    expect(plays()).toEqual(new Set(["paused"]));
    expect(lit()).toBe(`1${"0".repeat(count - 1)}`);
    // Neither a search nor a level means anything once it is off.
    rerender(<Icon level={0.01} searching off />);
    expect(shows(search)).toBe(false);
    expect(struck()).toBe(true);
  });

  it("draws nothing for a search that it is never told of", () => {
    const { container } = render(<Icon level={0.5} />);
    expect(part("-search")).toBeNull();
    expect(container.children).toHaveLength(1);
  });

  it("takes a number of bars", () => {
    const { rerender } = render(<Icon level={0.5} bars={count === 3 ? 2 : 5} />);
    expect(lit()).toBe(count === 3 ? "10" : "11100");
    for (const bars of [0, 99, Number.NaN, null]) {
      rerender(<Icon level={1} bars={bars as never} />);
      expect(lit().length, String(bars)).toBeGreaterThanOrEqual(2);
      expect(lit().length, String(bars)).toBeLessThanOrEqual(5);
    }
  });
});

describe.each(all)("%s", (_, Icon, shown, half) => {
  it("tells unknown from empty, by a question mark", () => {
    const { rerender } = render(<Icon level={0} />);
    const empty = root().innerHTML;
    for (const level of [null, undefined, Number.NaN, Number.POSITIVE_INFINITY, "1" as never]) {
      rerender(<Icon level={level} />);
      expect(mark(), String(level)).toBe("unknown");
      expect(root()).toHaveAttribute("data-unknown");
      expect(root().innerHTML).not.toBe(empty);
    }
    rerender(<Icon level={0} />);
    expect(root().innerHTML).toBe(empty);
    expect(root()).not.toHaveAttribute("data-unknown");
  });

  it("draws its level on the server, and keeps its elements from level to level", () => {
    document.body.innerHTML = renderToString(<Icon level={0.5} />);
    expect(shown()).toBe(half);
    expect(mark()).toBe("");
    document.body.innerHTML = "";
    const { rerender } = render(<Icon level={0.5} />);
    const before = Array.from(root().querySelectorAll("*"));
    for (const level of [0, 0.1, null, 1]) {
      rerender(<Icon level={level} />);
      expect(Array.from(root().querySelectorAll("*"))).toEqual(before);
    }
  });

  it("cuts its marks out by a mask of its own", () => {
    render(
      <>
        <Icon level={1} />
        <Icon level={1} />
      </>,
    );
    const masks = Array.from(document.querySelectorAll("mask"), ({ id }) => id);
    expect(new Set(masks).size).toBe(2);
    const users = Array.from(document.querySelectorAll("g[mask]"), (g) => g.getAttribute("mask"));
    expect(users).toEqual(masks.map((id) => `url(#${id})`));
  });

  it("is hidden without a label, and passes props and a ref to the svg", () => {
    const ref = createRef<SVGSVGElement>();
    const One = Icon as FC<BatteryLevelIconProps & { ref?: typeof ref }>;
    const { rerender } = render(<One ref={ref} id="phone" size="lg" className="text-info" />);
    expect(ref.current).toBe(root());
    expect(root()).toHaveAttribute("id", "phone");
    expect(root()).toHaveAttribute("aria-hidden", "true");
    expect(root()).toHaveAttribute("width", "1.5rem");
    expect(root()).toHaveClass("text-info");
    rerender(<One level={0.72} label="72%" />);
    expect(root()).toHaveAccessibleName("72%");
    rerender(<One level={0.72} aria-label="72%" />);
    expect(root()).toHaveAccessibleName("72%");
    expect(root()).not.toHaveAttribute("aria-hidden");
  });
});
