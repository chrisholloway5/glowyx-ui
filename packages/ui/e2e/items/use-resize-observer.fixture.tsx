// A canvas that its box gives a size, with a count of the calls and of the renders.
import { useResizeObserver } from "glowyx-ui";
import { useRef } from "react";
import { createRoot } from "react-dom/client";

let renders = 0;

function Drawing() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  renders += 1;
  useResizeObserver(box, ({ width, height }) => {
    const element = canvas.current;
    if (!element) return;
    element.width = width;
    element.height = height;
    document.body.dataset.renders = `${renders}`;
  });
  return (
    <div ref={box} data-testid="box" style={{ width: 300, height: 120, position: "relative" }}>
      <canvas ref={canvas} style={{ position: "absolute", width: "100%", height: "100%" }} />
    </div>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(<Drawing />);
