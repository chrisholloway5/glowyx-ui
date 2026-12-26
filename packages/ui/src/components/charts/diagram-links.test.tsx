import { render } from "@testing-library/react";
import { createRef, useId } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  ArrowHeads,
  type HeadKind,
  headLength,
  headUrl,
  LinkLabel,
  linkPath,
  placeLabels,
  roundedRoute,
} from "./diagram-links.js";

/** The points of a path, those that pull a curve among them. */
const pointsOf = (path: string) =>
  [...path.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => ({ x: Number(x), y: Number(y) }));

/** Where a path ends, and one length of a head further on: the tip. */
function tipOf(path: string) {
  const points = pointsOf(path);
  const end = points.at(-1) as { x: number; y: number };
  const before = points.filter(({ x, y }) => x !== end.x || y !== end.y).at(-1) as typeof end;
  const way = Math.hypot(end.x - before.x, end.y - before.y);
  return {
    x: end.x + ((end.x - before.x) / way) * headLength,
    y: end.y + ((end.y - before.y) / way) * headLength,
  };
}

const from = { x: 0, y: 0 };

describe("linkPath", () => {
  it("draws a straight line, an elbow and a curve, across and down", () => {
    const to = { x: 100, y: 60 };
    expect(linkPath(from, to, { line: "straight" })).toBe("M0 0L100 60");
    expect(linkPath(from, to, { line: "elbow" })).toBe(
      "M0 0L42 0Q50 0 50 8L50 52Q50 60 58 60L100 60",
    );
    expect(linkPath(from, to)).toBe("M0 0C50 0 50 60 100 60");
    expect(linkPath(from, to, { direction: "down" })).toBe("M0 0C0 30 100 30 100 60");
    expect(linkPath(from, to, { line: "elbow", direction: "down", radius: 0 })).toBe(
      "M0 0L0 30L100 30L100 60",
    );
  });

  it.each(["curve", "elbow", "straight"] as const)("ends a head's tip at the box (%s)", (line) => {
    for (const direction of ["right", "left", "down"] as const) {
      for (const to of [
        { x: 90, y: 40 },
        { x: -90, y: 40 },
        { x: 70, y: -80 },
        { x: 0, y: 60 },
        { x: 60, y: 0 },
      ]) {
        // An elbow or a curve between two places side by side arrives from the side.
        const level = direction === "down" ? to.y === 0 : to.x === 0;
        if (level && line !== "straight") continue;
        const tip = tipOf(linkPath(from, to, { line, direction, end: headLength }));
        expect(tip.x, `${direction} ${to.x} ${to.y}`).toBeCloseTo(to.x, 1);
        expect(tip.y, `${direction} ${to.x} ${to.y}`).toBeCloseTo(to.y, 1);
      }
    }
  });

  it("bends the links there and back to different sides, and still points at the node", () => {
    const to = { x: 100, y: 0 };
    const [, there] = pointsOf(linkPath(from, to, { line: "straight", bend: 10 }));
    const [, back] = pointsOf(linkPath(to, from, { line: "straight", bend: 10 }));
    // The point that pulls is twice as far as the curve comes.
    expect(there).toEqual({ x: 50, y: -20 });
    expect(back).toEqual({ x: 50, y: 20 });
    const tip = tipOf(linkPath(from, to, { line: "straight", bend: 10, end: headLength }));
    expect(tip.x).toBeCloseTo(100, 1);
    expect(tip.y).toBeCloseTo(0, 1);
  });

  it("turns no head round where two boxes nearly touch", () => {
    for (const line of ["curve", "elbow", "straight"] as const) {
      const points = pointsOf(linkPath(from, { x: 5, y: 0 }, { line, end: 8, start: 8 }));
      const [last, end] = points.slice(-2);
      expect(end?.x).toBeGreaterThan(last?.x ?? 0);
    }
  });

  it("draws nothing between one point, or without numbers", () => {
    expect(linkPath(from, from)).toBe("");
    for (const x of [Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(linkPath(from, { x, y: 1 }, { line: "elbow" })).toBe("");
      expect(linkPath(from, { x: 9, y: 0 }, { line: "straight", bend: x, end: x })).toBe(
        "M0 0L9 0",
      );
    }
  });
});

describe("roundedRoute", () => {
  it("rounds a corner without a kink", () => {
    const route = [from, { x: 50, y: 0 }, { x: 50, y: 50 }];
    // The curve begins and ends on the two steps and is pulled by their corner, so it runs on in their directions.
    expect(roundedRoute(route, 10)).toBe("M0 0L40 0Q50 0 50 10L50 50");
  });

  it("makes corners smaller where a step is short", () => {
    const route = [from, { x: 50, y: 0 }, { x: 50, y: 6 }, { x: 100, y: 6 }];
    expect(roundedRoute(route, 10)).toBe("M0 0L47 0Q50 0 50 3L50 3Q50 6 53 6L100 6");
  });

  it("leaves room at its ends along the way", () => {
    const route = [from, { x: 50, y: 0 }, { x: 50, y: 50 }];
    expect(roundedRoute(route, 0, { start: 5, end: headLength })).toBe("M5 0L50 0L50 42");
  });

  it("takes points twice, in one line, too few, and none", () => {
    expect(roundedRoute([from, from, { x: 9, y: 0 }, { x: 9, y: 0 }])).toBe("M0 0L9 0");
    expect(
      pointsOf(roundedRoute([from, { x: 9, y: 0 }, { x: 20, y: 0 }])).every((p) => p.y === 0),
    ).toBe(true);
    expect(roundedRoute([])).toBe("");
    expect(roundedRoute([from])).toBe("");
    expect(roundedRoute([from, { x: Number.NaN, y: 2 }])).toBe("");
    expect(roundedRoute([from, { x: 5, y: 0 }, { x: 5, y: 5 }], -4)).toBe("M0 0L5 0L5 5");
  });
});

describe("placeLabels", () => {
  const words = { width: 40, height: 16 };

  it("puts words in the middle of the longest step", () => {
    const route = [from, { x: 0, y: 30 }, { x: 200, y: 30 }, { x: 200, y: 60 }];
    expect(placeLabels([{ route, ...words }])).toEqual([{ x: 100, y: 30 }]);
    expect(
      placeLabels([
        { route: [], ...words },
        { route: [from], ...words },
      ]),
    ).toEqual([null, null]);
    expect(placeLabels([])).toEqual([]);
  });

  it("moves them along the line where two would meet, and off a node", () => {
    const places = placeLabels(
      [0, 18].map((x) => ({
        route: [
          { x, y: 0 },
          { x, y: 100 },
        ],
        ...words,
      })),
    );
    expect(Math.abs((places[0]?.y ?? 0) - (places[1]?.y ?? 0))).toBeGreaterThanOrEqual(16);
    expect(places.map((place) => place?.x)).toEqual([0, 18]);

    const [beside] = placeLabels(
      [{ route: [from, { x: 18, y: 0 }, { x: 18, y: 30 }, { x: 0, y: 30 }], ...words }],
      [{ x: -100, y: -5, width: 100, height: 40 }],
    );
    expect((beside?.x ?? 0) - 20).toBeGreaterThanOrEqual(0);
  });

  it("places 500 in a moment", () => {
    const labels = Array.from({ length: 500 }, (_, i) => ({
      route: [
        { x: i * 12, y: 0 },
        { x: i * 12, y: 40 },
        { x: i * 7, y: 40 },
        { x: i * 7, y: 90 },
      ],
      ...words,
    }));
    let least = Number.POSITIVE_INFINITY;
    for (let i = 0; i < 6 && least > 1000; i++) {
      const start = performance.now();
      placeLabels(
        labels,
        labels.map(({ route }) => ({ ...(route[0] ?? from), ...words })),
      );
      least = Math.min(least, performance.now() - start);
    }
    // 170 ms on a desktop, and 15 ms for 150 of them. More than a look at each pair would be seconds.
    expect(least).toBeLessThan(2000);
  });
});

function Diagram({ kinds }: { kinds: readonly HeadKind[] }) {
  const id = useId();
  return (
    <svg aria-hidden="true" data-id={id}>
      <ArrowHeads id={id} kinds={kinds} />
    </svg>
  );
}

describe("ArrowHeads", () => {
  const kinds: HeadKind[] = ["arrow", "open", "one", "many"];

  it("has a head for each kind once, under the address headUrl gives", () => {
    const { container } = render(<Diagram kinds={[...kinds, "arrow"]} />);
    const id = container.querySelector("svg")?.dataset.id ?? "";
    const heads = [...container.querySelectorAll("marker")];
    expect(heads.map((head) => `url(#${head.id})`)).toEqual(kinds.map((kind) => headUrl(id, kind)));
  });

  it.each([":r1:", "«r1»", "_r_1_", "my flow (1)"])("makes %s safe inside url()", (id) => {
    expect(headUrl(id, "arrow")).toMatch(/^url\(#[\w-]+\)$/);
  });

  it("ends each head one head's length after the line", () => {
    const { container } = render(
      <svg aria-hidden="true">
        <ArrowHeads id="a" kinds={kinds} />
      </svg>,
    );
    for (const path of container.querySelectorAll("path")) {
      const reach =
        path
          .getAttribute("d")
          ?.match(/-?[\d.]+/g)
          ?.map(Number) ?? [];
      // A round end or join of 1.5 adds up to 0.75.
      expect(Math.max(...reach)).toBeGreaterThanOrEqual(headLength - 0.75);
      expect(Math.max(...reach)).toBeLessThanOrEqual(headLength);
    }
    expect(container.querySelector("marker")).toHaveAttribute("orient", "auto-start-reverse");
  });

  it("takes the line's colour, and has the links' own for a browser that can't", () => {
    const html = renderToStaticMarkup(
      <svg aria-hidden="true">
        <ArrowHeads id="a" />
      </svg>,
    );
    expect(html).toContain("fill:context-stroke");
    expect(html).toContain("fill-muted-foreground");
  });
});

describe("LinkLabel", () => {
  it("stands at its point, out of the accessibility tree, and passes props on", () => {
    const ref = createRef<HTMLSpanElement>();
    const { getByText } = render(
      <LinkLabel
        ref={ref}
        x={40}
        y={25}
        className="text-foreground"
        title="Yes"
        style={{ zIndex: 2 }}
      >
        yes
      </LinkLabel>,
    );
    const label = getByText("yes");
    expect(ref.current).toBe(label);
    expect(label).toHaveAttribute("data-slot", "link-label");
    expect(label).toHaveAttribute("aria-hidden", "true");
    expect(label).toHaveAttribute("title", "Yes");
    expect(label).toHaveStyle({ left: "40px", top: "25px", zIndex: "2" });
    expect(label).toHaveClass("text-foreground");
    expect(label).not.toHaveClass("text-muted-foreground");
  });
});
