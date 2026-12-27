// Gradients as they were written, beside the same ones read and written again, and mixed in advance.
import { createRoot } from "react-dom/client";
import {
  colorAt,
  formatGradient,
  type Gradient,
  parseGradient,
} from "../../src/lib/gradient-css.js";

const insides = [
  "#f00, #00f",
  "red, lime, blue",
  "in oklch, #7c3aed, #22d3ee",
  "in oklch, blue, yellow",
  "in oklch, oklch(0.6 0.2 20), oklch(0.8 0.1 300)",
  "in oklch, crimson, tomato, indigo",
  // Two that a usual screen doesn't have.
  "in oklch, oklch(0.7 0.25 150), oklch(70% 0.3 330)",
  "oklch(0.6 0.15 20), oklch(0.8 0.1 150)",
  "in oklab, teal, gold 40%, navy",
  "red 20%, gold, teal, navy 80%",
  "red 60%, gold, teal 20%, navy",
  "red 0% 30%, gold 30% 60%, navy 60%",
  "gold -20%, navy 130%",
  "#ff000080, transparent, rgb(0 0 255 / 40%)",
  "in oklch, tomato, transparent",
];
const shapes = [
  (inside: string) => `linear-gradient(to right${/^in/.test(inside) ? " " : ", "}${inside})`,
  (inside: string) => `radial-gradient(${inside})`,
  (inside: string) => `conic-gradient(from 0.1turn${/^in/.test(inside) ? " " : ", "}${inside})`,
];
const all = [
  ...shapes.flatMap((shape) => insides.map(shape)),
  "linear-gradient(-30grad, red, blue)",
  "radial-gradient(circle, red, blue 70%)",
  "conic-gradient(red 90deg, blue 200deg)",
];

const WIDTH = 200;
const HEIGHT = 20;

function Strip({ css, column }: { css: string; column: number }) {
  return (
    <div
      style={{
        position: "absolute",
        left: column * WIDTH,
        width: WIDTH,
        height: HEIGHT,
        background: css,
      }}
    />
  );
}

/** With a grey at one end, Chrome mixes a gradient otherwise than `color-mix`, which has it right. */
const greys = [
  ["red", "white"],
  ["#222", "gold"],
  ["oklch(1 0 none)", "oklch(0.5 0.15 250)"],
  ["blue", "transparent"],
  // And colours that a usual screen doesn't have, which Safari mixes otherwise in a gradient.
  ["oklch(0.7 0.25 150)", "oklch(0.7 0.3 330)"],
] as const;

function App() {
  return all.map((css, row) => {
    const read = parseGradient(css) as Gradient;
    const places = Array.from({ length: 20 }, (_, i) => i * 5 + 2.25);
    return (
      <div
        key={css}
        data-css={css}
        data-colors={JSON.stringify(places.map((at) => colorAt(read, at)))}
        style={{ position: "absolute", left: 0, top: row * HEIGHT }}
      >
        <Strip css={css} column={0} />
        <Strip css={formatGradient(read)} column={1} />
        <Strip css={formatGradient(read, { fallback: true })} column={2} />
      </div>
    );
  });
}

Object.assign(window, {
  mixes: greys.flatMap(([from, to]) =>
    [10, 30, 50, 70, 90].map((at) => ({
      css: `color-mix(in oklch, ${from}, ${to} ${at}%)`,
      ours: colorAt(parseGradient(`linear-gradient(in oklch, ${from}, ${to})`) as Gradient, at),
    })),
  ),
});

// biome-ignore lint/style/noNonNullAssertion: the test puts it in the page.
createRoot(document.getElementById("root")!).render(<App />);
