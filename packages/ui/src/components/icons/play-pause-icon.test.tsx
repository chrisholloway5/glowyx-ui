import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PlayPauseIcon, type PlayPauseIconProps } from "./play-pause-icon.js";

type Point = [x: number, y: number];

const icon = () => document.querySelector("[data-slot=play-pause-icon]") as SVGSVGElement;
const arc = () => document.querySelector("[data-slot=play-pause-icon-progress]");

/** The corners of the drawing's clip-path in one of its states, 0 or 1. */
function outline(props: PlayPauseIconProps, on: 0 | 1): Point[] {
  const html = renderToStaticMarkup(<PlayPauseIcon {...props} />);
  const polygon = /clip-path:polygon\(evenodd,(.*?)\)"/.exec(html)?.[1] ?? "";
  const numbers = polygon.match(/calc\([^)]*\)[^)]*?\)|-?[\d.]+px/g) ?? [];
  const values = numbers.map((text) => {
    const [, start, way] =
      /^calc\(([-\d.]+)px \+ var\(--glowyx-icon-on\)\*([-\d.]+)px\)$/.exec(text) ?? [];
    return start === undefined ? Number.parseFloat(text) : Number(start) + on * Number(way);
  });
  return values.flatMap((x, i) => (i % 2 ? [] : [[x, values[i + 1] ?? Number.NaN] as Point]));
}

/** The area inside a line of points and its centre of mass. */
function mass(points: Point[]) {
  let [area, x, y] = [0, 0, 0];
  points.forEach(([x1, y1], i) => {
    const [x2, y2] = points[(i + 1) % points.length] as Point;
    const cross = x1 * y2 - x2 * y1;
    area += cross / 2;
    x += ((x1 + x2) * cross) / 6;
    y += ((y1 + y2) * cross) / 6;
  });
  return { area, x: x / area, y: y / area };
}

// The movement and the drawing itself: e2e/items/play-pause-icon.spec.ts.
describe("PlayPauseIcon", () => {
  it("is drawn in either state by the server", () => {
    expect(renderToStaticMarkup(<PlayPauseIcon on />)).toContain("[--glowyx-icon-on:1]");
    expect(renderToStaticMarkup(<PlayPauseIcon on={false} />)).toContain("[--glowyx-icon-on:0]");
    // Without `on` it follows its button.
    expect(renderToStaticMarkup(<PlayPauseIcon />)).toContain("aria-pressed");
  });

  it("has the centre of mass of each drawing in the middle", () => {
    for (const to of ["pause", "stop"] as const) {
      for (const framed of [false, true]) {
        for (const on of [0, 1] as const) {
          const { area, x, y } = mass(outline({ to, framed }, on));
          expect(area).toBeGreaterThan(framed ? 25 : 100);
          expect(x, `${to} ${on}`).toBeCloseTo(12, 1);
          expect(y, `${to} ${on}`).toBeCloseTo(12, 1);
        }
      }
    }
  });

  it("is an outline with a hole, but for a bar in a circle, which is all line", () => {
    const hole = (props: PlayPauseIconProps, on: 0 | 1) => {
      const points = outline({ look: "line", ...props }, on);
      return mass(points.slice(points.length / 2)).area;
    };
    for (const weight of ["light", "regular", "bold"] as const) {
      expect(hole({ weight }, 0)).toBeGreaterThan(40);
      expect(hole({ weight }, 1)).toBeGreaterThan(40);
      expect(hole({ weight, framed: true }, 0)).toBeGreaterThan(5);
      expect(hole({ weight, framed: true }, 1)).toBeCloseTo(0);
    }
  });

  it("stays on the grid in every look and weight, and within the circle when it has one", () => {
    for (const look of ["solid", "line"] as const) {
      for (const weight of ["light", "regular", "bold"] as const) {
        for (const to of ["pause", "stop"] as const) {
          for (const on of [0, 1] as const) {
            const alone = outline({ look, weight, to }, on).flat();
            expect(alone.every((n) => n >= 0 && n <= 24)).toBe(true);
            const far = outline({ look, weight, to, framed: true }, on).map(([x, y]) =>
              Math.hypot(x - 12, y - 12),
            );
            expect(Math.max(...far)).toBeLessThan(8);
          }
        }
      }
    }
  });

  it("has round corners, also where it is large on a film's picture", () => {
    for (const look of ["solid", "line"] as const) {
      const all = outline({ look }, 0);
      const line = look === "line" ? all.slice(0, all.length / 2) : all;
      // Without the bridges between the halves, which nobody sees.
      const points = line.filter(
        ([x], i) => x !== 12 && String(line.at(i - 1)) !== String(line[i]),
      );
      const turns = points.map(([x, y], i) => {
        const [before, after] = [points.at(i - 1), points[(i + 1) % points.length]] as Point[];
        const [from, to] = [before, after].map((other) =>
          other ? Math.atan2(other[1] - y, other[0] - x) : 0,
        ) as Point;
        const between = Math.abs(from - to) % (2 * Math.PI);
        return 180 - (Math.min(between, 2 * Math.PI - between) * 180) / Math.PI;
      });
      expect(turns.length).toBeGreaterThan(9);
      expect(Math.max(...turns)).toBeLessThan(45);
    }
  });

  it("draws how much has been played, and is safe with numbers a player gives", () => {
    const { rerender } = render(<PlayPauseIcon progress={0.25} />);
    expect(arc()).toHaveAttribute("stroke-dasharray", "25 200");
    rerender(<PlayPauseIcon progress={2} />);
    expect(arc()).toHaveAttribute("stroke-dasharray", "100 200");
    for (const none of [0, -1, Number.NaN]) {
      rerender(<PlayPauseIcon progress={none} />);
      expect(arc()).toBeNull();
      expect(document.querySelector("[data-slot=play-pause-icon-frame]")).toBeInTheDocument();
    }
    expect(icon().outerHTML).not.toContain("NaN");
    rerender(<PlayPauseIcon progress={0.5} framed={false} />);
    expect(icon().querySelector("circle")).toBeNull();
  });

  it("isn't turned round in right-to-left text", () => {
    expect(renderToStaticMarkup(<PlayPauseIcon framed progress={0.5} />)).not.toMatch(/rtl:/);
  });

  it("is hidden, or an image with a label, and passes props, a ref and classes on", () => {
    const ref = createRef<SVGSVGElement>();
    const { rerender } = render(<PlayPauseIcon ref={ref} id="play" className="text-primary" />);
    expect(ref.current).toBe(icon());
    expect(icon()).toHaveAttribute("aria-hidden", "true");
    expect(icon()).toHaveAttribute("id", "play");
    expect(icon()).toHaveClass("text-primary");
    rerender(<PlayPauseIcon on label="Playing" />);
    expect(screen.getByRole("img", { name: "Playing" })).toBe(icon());
  });
});
