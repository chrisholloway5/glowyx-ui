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
    // What the browser itself needs for as many pictures as large as a point, all copied from one place.
    const dot = document.createElement("canvas");
    dot.width = 24;
    dot.height = 24;
    dot.getContext("2d")?.fillRect(4, 4, 16, 16);
    const bareFrom = performance.now();
    context.setTransform(1, 0, 0, 1, 0, 0);
    for (const { x, y } of many) {
      context.drawImage(
        dot,
        0,
        0,
        24,
        24,
        Math.round(x * 12) - 12,
        Math.round(y * 5.12) - 12,
        24,
        24,
      );
    }
    context.getImageData(0, 0, 1, 1);
    const bare = performance.now() - bareFrom;
    findPoint(many, { x: 1, y: 1, ...size });
    const start = performance.now();
    for (let i = 0; i < 100; i++) findPoint(many, { x: i * 6, y: 128, ...size });
    out.textContent = `${drawn} ${(performance.now() - start) / 100} ${bare}`;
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
