// Two places where charts that measure themselves go wrong, for use-chart-size.spec.ts.
import { useRef, useState } from "react";
import { useChartSize } from "../../src/hooks/use-chart-size.js";

function Plot({ name }: { name: string }) {
  const box = useRef<HTMLDivElement>(null);
  const { width, height, measured } = useChartSize(box);
  return (
    <div data-testid={name} style={{ position: "relative", minHeight: 160 }}>
      <div ref={box} style={{ position: "absolute", inset: 0 }}>
        {/* A canvas in the line of the text, whose gap below makes other charts grow. */}
        <canvas width={width} height={height} style={{ display: "inline-block" }} />
      </div>
      <output data-testid={`${name}-size`} style={{ position: "absolute" }}>
        {`${width} x ${height}${measured ? "" : " guessed"}`}
      </output>
    </div>
  );
}

export function Grid() {
  const [width, setWidth] = useState(600);
  return (
    <>
      <button type="button" onClick={() => setWidth(width - 10)}>
        Resize
      </button>
      <div style={{ display: "grid", gridAutoRows: "auto", width }}>
        <Plot name="cell" />
      </div>
    </>
  );
}

export function Tabs() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(!open)}>
        Tab
      </button>
      <div hidden={!open} style={{ width: 500 }}>
        <Plot name="panel" />
      </div>
    </>
  );
}
