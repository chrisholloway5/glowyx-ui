// Eight parts of one colour with their patterns, in a drawing at its own size and in one stretched to three times its
// width: chart-patterns.spec.ts looks at their pixels.
import { useId } from "react";
import { createRoot } from "react-dom/client";
import {
  noValueMark,
  PatternDefs,
  patternMark,
} from "../../src/components/charts/chart-patterns.js";
import { noValueFill } from "../../src/lib/chart-color-scale.js";

const parts = Array.from({ length: 8 }, () => "rgb(0, 0, 255)");

function Drawing({ width, patterns }: { width: number; patterns: boolean }) {
  const id = useId();
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 40"
      preserveAspectRatio="none"
      style={{ display: "block", width, height: 40 }}
    >
      <PatternDefs id={id} colors={parts} pixel={[320 / width, 1]} />
      {parts.map((color, index) => (
        <rect
          // biome-ignore lint/suspicious/noArrayIndexKey: all have one colour
          key={index}
          data-slot="part"
          data-testid={`part-${width}-${patterns}-${index}`}
          x={index * 40 + 2}
          y={2}
          width={36}
          height={36}
          {...patternMark({ id, index, color, patterns })}
        />
      ))}
    </svg>
  );
}

/** A place without a value, drawn in SVG and in HTML. */
function NoValue() {
  const id = useId();
  return (
    <>
      <svg aria-hidden="true" width={40} height={40} style={{ display: "block" }}>
        <PatternDefs id={id} noValue />
        <rect data-slot="part" data-testid="none-svg" width={40} height={40} {...noValueMark(id)} />
      </svg>
      <div
        data-slot="part"
        data-testid="none-html"
        className={noValueFill}
        style={{ width: 40, height: 40 }}
      />
    </>
  );
}

function App() {
  return (
    <main>
      <Drawing width={320} patterns />
      <Drawing width={960} patterns />
      <Drawing width={320} patterns={false} />
      <NoValue />
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
