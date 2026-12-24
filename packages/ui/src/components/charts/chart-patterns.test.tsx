import { render } from "@testing-library/react";
import { useId } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { noValueMark, PatternDefs, patternFill, patternMark } from "./chart-patterns.js";

const colors = ["red", "green", "blue", "gold", "teal", "pink", "gray", "navy", "red", "green"];

function Slices({ patterns = true, parts = colors }: { patterns?: boolean; parts?: string[] }) {
  const id = useId();
  return (
    <svg aria-hidden="true">
      <PatternDefs id={id} colors={parts} />
      {parts.map((color, index) => (
        <path
          // biome-ignore lint/suspicious/noArrayIndexKey: two slices share a colour
          key={index}
          data-index={index}
          {...patternMark({ id, index, color, patterns })}
        />
      ))}
    </svg>
  );
}

const allPatterns = () => Array.from(document.querySelectorAll("pattern"));
const slice = (index: number) =>
  document.querySelector<SVGPathElement>(`path[data-index="${index}"]`) as SVGPathElement;
/** What a pattern draws, without its colour. */
const drawing = (pattern: Element | undefined) =>
  [pattern?.getAttribute("patternTransform"), pattern?.innerHTML].join(" ");

describe("patternFill", () => {
  it.each([":r1:", "«r1»", "_r_1_", "a b(c)'\""])("is safe inside url() with the id %s", (id) => {
    expect(patternFill(id, 2)).toMatch(/^url\(#[\w-]+\)$/);
  });

  it("names the pattern that PatternDefs draws", () => {
    render(
      <svg aria-hidden="true">
        <PatternDefs id=":r1:" colors={["red", "blue"]} />
      </svg>,
    );
    expect(allPatterns().map(({ id }) => `url(#${id})`)).toEqual([
      patternFill(":r1:", 0),
      patternFill(":r1:", 1),
    ]);
  });
});

describe("PatternDefs", () => {
  it("draws eight that differ without their colour, then starts again with the next fill", () => {
    render(<Slices parts={Array.from({ length: 10 }, () => "red")} />);
    const drawn = allPatterns().map(drawing);
    expect(new Set(drawn.slice(0, 8)).size).toBe(8);
    expect(drawn[8]).toBe(drawn[1]);
    expect(drawn[9]).toBe(drawn[2]);
  });

  it("shares no id between two charts on a page", () => {
    render(
      <>
        <Slices />
        <Slices />
      </>,
    );
    const ids = allPatterns().map(({ id }) => id);
    expect(ids).toHaveLength(20);
    expect(new Set(ids).size).toBe(20);
  });

  it("takes the system's colours in forced colours", () => {
    render(<Slices />);
    for (const mark of document.querySelectorAll("pattern > *")) {
      expect(mark.getAttribute("class")).toMatch(
        /forced-colors:(fill|stroke)-(\[Canvas(Text)?\]|none)/,
      );
    }
  });

  it("keeps its size when the drawing is stretched", () => {
    const { rerender } = render(
      <svg aria-hidden="true">
        <PatternDefs id="a" colors={["red", "red", "red"]} pixel={0.5} />
      </svg>,
    );
    expect(allPatterns()[2]).toHaveAttribute("patternTransform", "scale(0.5 0.5) rotate(45)");
    rerender(
      <svg aria-hidden="true">
        <PatternDefs id="a" colors={["red", "red", "red"]} pixel={[0.25, 2]} />
      </svg>,
    );
    expect(allPatterns()[2]).toHaveAttribute("patternTransform", "scale(0.25 2) rotate(45)");
  });

  it("draws none without colours", () => {
    render(<Slices parts={[]} />);
    expect(allPatterns()).toHaveLength(0);
  });

  it("draws on the server too", () => {
    expect(renderToString(<Slices />).match(/<pattern/g)).toHaveLength(10);
  });
});

describe("patternMark", () => {
  it("fills with the plain colour unless patterns are asked for, but for forced colours", () => {
    render(<Slices patterns={false} />);
    expect(slice(2)).toHaveClass("fill-(--chart-color)", "forced-colors:fill-(--chart-pattern)");
    expect(slice(2)).not.toHaveClass("fill-(--chart-pattern)", "stroke-(--chart-color)");
    expect(slice(2).style.getPropertyValue("--chart-color")).toBe("blue");
    expect(slice(2).style.getPropertyValue("--chart-pattern")).toBe(
      `url(#${allPatterns()[2]?.id}) blue`,
    );
  });

  it("fills with the pattern and outlines it in the colour", () => {
    render(<Slices />);
    expect(slice(1)).toHaveClass("fill-(--chart-pattern)", "stroke-(--chart-color)");
  });

  it("leaves the solid one solid, in either case", () => {
    for (const patterns of [true, false]) {
      const { className, style } = patternMark({ id: "a", index: 0, color: "red", patterns });
      expect(className).toContain("forced-colors:fill-[CanvasText]");
      expect(style).toEqual({ "--chart-color": "red" });
    }
  });
});

describe("noValueMark", () => {
  it("takes the hatch that PatternDefs draws when it is told to, at the size of the others", () => {
    const { rerender } = render(
      <svg aria-hidden="true">
        <PatternDefs id=":r1:" noValue pixel={0.5} />
      </svg>,
    );
    const [hatch] = allPatterns();
    expect(allPatterns()).toHaveLength(1);
    expect(hatch).toHaveAttribute("patternTransform", "scale(0.5 0.5) rotate(45)");
    expect(noValueMark(":r1:")).toEqual({
      className: "fill-(--chart-pattern)",
      style: { "--chart-pattern": `url(#${hatch?.id}) var(--card, Canvas)` },
    });
    rerender(
      <svg aria-hidden="true">
        <PatternDefs id=":r1:" />
      </svg>,
    );
    expect(allPatterns()).toHaveLength(0);
  });
});
