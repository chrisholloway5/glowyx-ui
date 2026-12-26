import { render } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { AssistantStateIcon } from "./assistant-state-icon.js";

const states = ["idle", "listening", "thinking", "speaking", "waiting", "error"] as const;
const slot = (name: string) => `[data-slot=assistant-state-icon${name}]`;
const icon = () => document.querySelector(slot("")) as SVGSVGElement;
const lines = () => Array.from(icon().querySelectorAll("path"));
const drawn = () => lines().map((line) => line.getAttribute("d") ?? "");
const looped = () => lines().filter((line) => line.getAttribute("class")?.includes("animation:"));

/** How wide and how high each line is, and where its middle is. */
const boxes = () =>
  drawn().map((d) => {
    const numbers = (d.match(/-?[\d.]+/g) ?? []).map(Number);
    const x = numbers.filter((_, index) => index % 2 === 0);
    const y = numbers.filter((_, index) => index % 2 === 1);
    const size = (all: number[]) => Math.max(...all) - Math.min(...all);
    return { x: x[0] ?? 0, width: size(x), height: size(y) };
  });
/** Of the lines at the start, in the middle and at the end. */
const heights = () => boxes().map(({ height }) => height);

/** What a server wrote is put into the page by hand, so nobody else takes it away. */
afterEach(() => {
  document.body.innerHTML = "";
});

describe("AssistantStateIcon", () => {
  it("draws every state on the server as it is", () => {
    const { rerender } = render(<AssistantStateIcon />);
    expect(icon()).toHaveAttribute("data-state", "idle");
    const wanted = states.map((state) => {
      rerender(<AssistantStateIcon state={state} />);
      return [state, ...drawn()];
    });
    expect(new Set(wanted.map((parts) => parts.slice(1).join())).size).toBe(states.length);
    states.forEach((state, index) => {
      document.body.innerHTML = renderToString(<AssistantStateIcon state={state} />);
      expect([icon().getAttribute("data-state"), ...drawn()]).toEqual(wanted[index]);
    });
  });

  it("has the same three lines with the same curves in every state, so that CSS can bend them", () => {
    const { rerender } = render(<AssistantStateIcon />);
    const before = lines();
    const curves = () => drawn().map((d) => d.replace(/-?[\d.]+/g, "0"));
    const wanted = curves();
    expect(before).toHaveLength(3);
    for (const state of states) {
      rerender(<AssistantStateIcon state={state} />);
      expect(lines()).toEqual(before);
      expect(curves(), state).toEqual(wanted);
    }
  });

  it("has a dot in the middle between two arcs that are the same", () => {
    render(<AssistantStateIcon state="speaking" level={0.3} />);
    const [start = "", , end = ""] = drawn();
    const mirrored = start.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${24 - x} ${y}`);
    const numbers = (d: string) => (d.match(/-?[\d.]+/g) ?? []).map((n) => Number(n).toFixed(2));
    expect(numbers(mirrored)).toEqual(numbers(end));
  });

  it("raises the bars with the voice, the one in the middle the most", () => {
    const { rerender } = render(<AssistantStateIcon state="listening" level={0} />);
    const seen = [0, 0.1, 0.4, 0.7, 1].map((level) => {
      rerender(<AssistantStateIcon state="listening" level={level} />);
      return heights();
    });
    for (const [start = 0, middle = 0, end = 0] of seen) {
      expect(start).toBeCloseTo(end, 5);
      expect(middle).toBeGreaterThan(start);
    }
    for (const place of [0, 1]) {
      const one = seen.map((all) => all[place] ?? 0);
      expect(one).toEqual([...one].sort((a, b) => a - b));
      expect(new Set(one).size).toBe(seen.length);
    }
    // A voice that rests leaves bars, not the dots of an assistant that thinks.
    expect(seen[0]?.[0]).toBeGreaterThan(1);
  });

  it("sends the waves further out with a louder voice", () => {
    const { rerender } = render(<AssistantStateIcon state="speaking" level={0} />);
    const distance = () => 12 - (boxes()[0]?.x ?? 0);
    const quiet = distance();
    rerender(<AssistantStateIcon state="speaking" level={1} />);
    expect(distance()).toBeGreaterThan(quiet + 1);
  });

  it("keeps to its scale, and takes what is no number as no level", () => {
    const { rerender } = render(<AssistantStateIcon state="listening" />);
    const at = (level: unknown) => {
      rerender(<AssistantStateIcon state="listening" level={level as number} />);
      return [...drawn(), looped().length];
    };
    const without = at(undefined);
    expect(at(-3)).toEqual(at(0));
    expect(at(Number.NEGATIVE_INFINITY)).toEqual(at(0));
    expect(at(1.2)).toEqual(at(1));
    for (const level of [Number.NaN, null, "loud"]) expect(at(level), `${level}`).toEqual(without);
  });

  it("goes on moving only while it listens, thinks or speaks, and by itself only without a level", () => {
    const { rerender } = render(<AssistantStateIcon />);
    const count = (props: { state: (typeof states)[number]; level?: number }) => {
      rerender(<AssistantStateIcon {...props} />);
      return looped().length;
    };
    expect(states.map((state) => count({ state }))).toEqual([0, 3, 3, 2, 0, 0]);
    expect(states.map((state) => count({ state, level: 0.5 }))).toEqual([0, 0, 3, 0, 0, 0]);
  });

  it("keeps its keyframes out of the svg, out of which React hoists nothing", () => {
    const { container, rerender } = render(<AssistantStateIcon state="thinking" />);
    const before = icon();
    expect(document.documentElement.innerHTML).toContain(
      "@keyframes glowyx-assistant-state-icon-thinking",
    );
    expect(container.querySelector("svg style")).toBeNull();
    // Without a loop there are none, and the icon is still the same one.
    rerender(<AssistantStateIcon state="idle" />);
    expect(icon()).toBe(before);
  });

  it("holds still with reduced motion", () => {
    const { rerender } = render(<AssistantStateIcon />);
    for (const state of states) {
      rerender(<AssistantStateIcon state={state} />);
      expect(icon()).toHaveClass("motion-reduce:**:transition-none");
      for (const line of lines()) {
        for (const one of line.getAttribute("class")?.match(/\S*animation:\S*/g) ?? []) {
          expect(one).toMatch(/^motion-safe:/);
        }
      }
    }
  });

  it("takes a state it doesn't know as idle", () => {
    for (const state of ["connecting", "toString", null] as never[]) {
      render(<AssistantStateIcon state={state} />);
      expect(icon()).toHaveAttribute("data-state", "idle");
      document.body.innerHTML = "";
    }
  });

  it("is hidden beside a text and named where it stands alone", () => {
    const { rerender } = render(<AssistantStateIcon state="thinking" />);
    expect(icon()).toHaveAttribute("aria-hidden", "true");
    rerender(<AssistantStateIcon state="thinking" label="The assistant is thinking" />);
    expect(icon()).toHaveAttribute("aria-label", "The assistant is thinking");
    expect(icon()).toHaveAttribute("role", "img");
  });

  it("hands its ref, its size and other attributes to the svg", () => {
    const ref = createRef<SVGSVGElement>();
    render(
      <AssistantStateIcon
        ref={ref}
        level={0.4}
        size={32}
        weight="bold"
        className="text-info"
        id="helper"
      />,
    );
    expect(ref.current).toBe(icon());
    expect(icon()).toHaveAttribute("width", "2rem");
    expect(lines()[1]).toHaveAttribute("stroke-width", "2.5");
    expect(icon()).toHaveAttribute("id", "helper");
    expect(icon()).toHaveClass("text-info");
    for (const name of ["level", "data-on", "data-off"]) expect(icon()).not.toHaveAttribute(name);
  });
});
