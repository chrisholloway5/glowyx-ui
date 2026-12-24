import { type CSSProperties, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { useScrollProgress } from "../../src/hooks/use-scroll-progress.js";

/** Writes its number into itself, and moves with it. */
function Item({ name, style }: { name: string; style?: CSSProperties }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const calls = useRef(0);
  useScrollProgress(ref, (progress, offset) => {
    const element = ref.current;
    if (!element) return;
    calls.current += 1;
    element.dataset.calls = String(calls.current);
    element.dataset.offset = String(Math.round(offset));
    element.textContent = progress.toFixed(3);
    element.style.transform = `translateY(${progress * 80}px)`;
  });
  return <p ref={ref} data-testid={name} style={{ height: 100, margin: 0, ...style }} />;
}

function App() {
  const [above, setAbove] = useState(0);
  const [items, setItems] = useState(1);
  return (
    <>
      <button type="button" style={{ position: "fixed", right: 0 }} onClick={() => setAbove(100)}>
        Show the picture
      </button>
      <button
        type="button"
        style={{ position: "fixed", right: 0, top: 40 }}
        onClick={() => setItems(20)}
      >
        Fill the list
      </button>
      <div style={{ height: 700, overflowAnchor: "none" }} />
      <div style={{ height: above, overflowAnchor: "none" }} />
      <Item name="page" />
      <div data-testid="list" style={{ height: 200, overflow: "auto", overflowAnchor: "none" }}>
        <Item name="listed" />
        {Array.from({ length: items }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: they are only added at the end
          <div key={i} style={{ height: 40 }} />
        ))}
      </div>
      <div style={{ height: 3000 }} />
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
