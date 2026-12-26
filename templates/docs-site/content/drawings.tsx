import type { ReactNode } from "react";
import {
  chance,
  circle,
  hatch,
  inOrder,
  lengthOf,
  type Point,
  pathOf,
  type Stroke,
  wayBetween,
} from "@/lib/geometry";

/** Words on a drawing, in its own units. They keep their size on a phone, where the drawing gets smaller. */
export interface Label {
  x: number;
  y: number;
  text: string;
  /** Which part of the words stands at `x`. Default: their middle. */
  align?: "start" | "end";
}

export interface Drawing {
  width: number;
  height: number;
  labels: readonly Label[];
  lines: ReactNode;
}

/** A line of the pen, one of the pencil, and one that the pen takes in the air. The stylesheet has their colours. */
const Ink = ({ d, second }: { d: string; second?: boolean }) => (
  <path d={d} className={second ? "ink-second" : "ink"} />
);
const Pencil = ({ d }: { d: string }) => <path d={d} className="pencil" />;
const Air = ({ d }: { d: string }) => <path d={d} className="air" />;

const box = (x: number, y: number, width: number, height: number) =>
  `M${x} ${y}h${width}v${height}h${-width}z`;
const moved = (stroke: Stroke, by: number, down = 0): Stroke =>
  stroke.map(([x, y]): Point => [x + by, y + down]);

const millimetres = (length: number) =>
  `${Math.round(length).toLocaleString("en-US")} mm in the air`;

/** Two sheets of A4: the corner that is 0, 0 stays the upper left one, however the paper lies. */
function paper(): Drawing {
  const [short, long, margin] = [210, 297, 15];
  const beside = short + 70;
  const arrows = (x: number) => `M${x} -14h52m-7 -5l7 5l-7 5M${x - 14} 0v52m-5 -7l5 7l5 -7`;
  const lines = [
    [0, short, long],
    [beside, long, short],
  ].map(([x = 0, width = 0, height = 0]) => (
    <g key={x}>
      <Pencil d={box(x, 0, width, height)} />
      <Air d={box(x + margin, margin, width - 2 * margin, height - 2 * margin)} />
      <Ink d={arrows(x)} />
      <Ink d={`M${x - 4} 0h8M${x} -4v8`} />
    </g>
  ));
  return {
    width: 640,
    height: 340,
    labels: [
      { x: 95, y: 13, text: "x" },
      { x: 24, y: 92, text: "y" },
      { x: 143, y: 175, text: "210 × 297" },
      { x: beside + 187, y: 131, text: "297 × 210" },
    ],
    lines: <g transform="translate(38 27)">{lines}</g>,
  };
}

/** Forty short lines, plotted in the order of the file and in the best one. */
function order(): Drawing {
  const next = chance(11);
  const size = 150;
  const strokes = Array.from({ length: 36 }, (): Stroke => {
    const [x, y, angle] = [14 + next() * 122, 14 + next() * 122, next() * Math.PI];
    return [
      [x - 6 * Math.cos(angle), y - 6 * Math.sin(angle)],
      [x + 6 * Math.cos(angle), y + 6 * Math.sin(angle)],
    ];
  });
  const panels = [strokes, inOrder(strokes)].map((all, i) => ({
    all: all.map((stroke) => moved(stroke, i * (size + 20))),
    air: wayBetween(all).map((way) => moved(way, i * (size + 20))),
  }));
  return {
    width: 2 * size + 20,
    height: size + 20,
    labels: panels.map(({ air }, i) => ({
      x: size / 2 + i * (size + 20),
      y: size + 12,
      text: millimetres(air.reduce((sum, way) => sum + lengthOf(way), 0)),
    })),
    lines: panels.map(({ all, air }, i) => (
      // biome-ignore lint/suspicious/noArrayIndexKey: two panels that never change places
      <g key={i}>
        <Pencil d={box(i * (size + 20), 0, size, size)} />
        <Air d={pathOf(air)} />
        <Ink d={pathOf(all)} />
      </g>
    )),
  };
}

/** The same circle with four ways to fill it. */
function hatching(): Drawing {
  const ways = [
    { gap: 4, angles: [45] },
    { gap: 2, angles: [45] },
    { gap: 4, angles: [0] },
    { gap: 4, angles: [45, 135] },
  ];
  return {
    width: 320,
    height: 92,
    labels: ways.map(({ gap, angles }, i) => ({
      x: 40 + i * 80,
      y: 85,
      text: `${gap} mm, ${angles.map((angle) => `${angle}°`).join(" + ")}`,
    })),
    lines: ways.map(({ gap, angles }, i) => {
      const shape = circle([40 + i * 80, 38], 32);
      return (
        <Ink
          // biome-ignore lint/suspicious/noArrayIndexKey: four that never change places
          key={i}
          d={pathOf([shape, ...angles.flatMap((angle) => hatch(shape.slice(1), gap, angle))])}
        />
      );
    }),
  };
}

/** A boat in two colours: with the second one in its place, and after the paper has moved. */
function pens(): Drawing {
  const cross = (x: number, y: number) => `M${x - 4} ${y}h8M${x} ${y - 4}v8`;
  const crosses = [cross(12, 12), cross(138, 12), cross(12, 98), cross(138, 98)].join("");
  const hull: Stroke = [
    [28, 74],
    [122, 74],
    [106, 90],
    [42, 90],
  ];
  const sails: Stroke[] = [
    [
      [72, 20],
      [72, 66],
      [36, 66],
    ],
    [
      [78, 28],
      [78, 66],
      [108, 66],
    ],
  ];
  const first = `${pathOf([hull], true)}${pathOf(hatch(hull, 3, 0))}M75 14v60`;
  const second = pathOf(sails, true) + pathOf(sails.flatMap((sail) => hatch(sail, 4, 60)));
  const panel = (x: number, by: number) => (
    <g key={x} transform={`translate(${x} 0)`}>
      <Pencil d={box(0, 0, 150, 110)} />
      <Ink d={crosses + first} />
      <g transform={`translate(${by} ${by / 2})`}>
        <Ink second d={crosses + second} />
      </g>
    </g>
  );
  return {
    width: 320,
    height: 130,
    labels: [
      { x: 75, y: 122, text: "The crosses meet" },
      { x: 245, y: 122, text: "The paper has moved 5 mm" },
    ],
    lines: [panel(0, 0), panel(170, 5)],
  };
}

/** One circle as fewer and fewer straight lines. */
function detail(): Drawing {
  const radius = 34;
  const steps = [3, 0.5, 0.05].map((tolerance) => ({
    tolerance,
    stroke: circle([0, 0], radius, tolerance),
  }));
  return {
    width: 320,
    height: 98,
    labels: steps.map(({ tolerance, stroke }, i) => ({
      x: 55 + i * 105,
      y: 90,
      text: `${tolerance} mm: ${stroke.length - 1} lines`,
    })),
    lines: steps.map(({ tolerance, stroke }, i) => (
      <Ink key={tolerance} d={pathOf([moved(stroke, 55 + i * 105, 40)])} />
    )),
  };
}

/** The drawings that a sheet can show: `![What it shows](drawing:paper "Its caption")`. */
export const drawings: Readonly<Record<string, () => Drawing>> = {
  paper,
  order,
  hatching,
  pens,
  detail,
};
