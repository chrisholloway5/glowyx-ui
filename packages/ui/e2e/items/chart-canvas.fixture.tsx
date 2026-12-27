// A canvas with points for chart-canvas.spec.ts, which reads its pixels.
import { useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { drawPoints, findPoint, watchChartCanvas } from "../../src/lib/chart-canvas.js";
import { type PointShape, pointShapes } from "../../src/lib/chart-marks.js";

const shapes = Object.keys(pointShapes) as PointShape[];
const many = Array.from({ length: 10_000 }, (_, i) => ({
  x: (i * 7919) % 100,
  y: (i * 104_729) % 97,
  series: i % 8,
}));

function App() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let draws = 0;
    const watch = watchChartCanvas(canvas, ({ context, size, pixelRatio, colorOf }) => {
      draws += 1;
      canvas.dataset.draws = String(draws);
      drawPoints(
        context,
        shapes.map((_, series) => ({ x: 10 + series * 11, y: 50, size: 20, series })),
        {
          size,
          pixelRatio,
          styles: shapes.map((shape) => ({ color: colorOf("var(--chart-1)"), shape })),
          surface: colorOf("var(--card)"),
        },
      );
    });
    return () => watch?.stop();
  }, []);

  const measure = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 512;
    const context = canvas.getContext("2d");
    const out = document.getElementById("time");
    if (!context || !out) return;
    const size = { width: 600, height: 256 };
    const styles = shapes.map((shape) => ({ color: "rgb(60 60 200)", shape }));
    const draw = () => drawPoints(context, many, { size, pixelRatio: 2, styles, surface: "white" });
    draw();
    const from = performance.now();
    draw();
    // Until the pixels are there, and not only the orders for them.
    context.getImageData(0, 0, 1, 1);
    const drawn = performance.now() - from;
    findPoint(many, { x: 1, y: 1, ...size });
    const start = performance.now();
    for (let i = 0; i < 100; i++) findPoint(many, { x: i * 6, y: 128, ...size });
    out.textContent = `${drawn} ${(performance.now() - start) / 100}`;
  };

  return (
    <main>
      <div id="theme" style={{ transition: "color 5s", width: 400, height: 100 }}>
        <canvas ref={ref} style={{ display: "block", width: "100%", height: "100%" }} />
      </div>
      <button type="button" onClick={measure}>
        Measure
      </button>
      <output id="time" />
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
