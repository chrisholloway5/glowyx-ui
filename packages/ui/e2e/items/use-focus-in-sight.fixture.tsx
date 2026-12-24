import { type CSSProperties, useRef } from "react";
import { createRoot } from "react-dom/client";
import { useFocusInSight } from "../../src/hooks/use-focus-in-sight.js";

const HEIGHT = 300;
const names = ["One", "Two", "Three"];

/** Cards that slide over each other. Buttons, since Safari's Tab passes links by. What covers a link is no box around it, so no browser scrolls. */
function Cards({ prefix, top }: { prefix: string; top: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useFocusInSight(ref, (target) => {
    const card = target.closest<HTMLElement>("[data-card]");
    const index = Number(card?.dataset.card);
    const next = ref.current?.children[index + 1];
    const stack = ref.current as HTMLElement;
    const box = stack.closest<HTMLElement>("[data-panel]");
    const from = box
      ? stack.offsetTop
      : stack.getBoundingClientRect().top + document.documentElement.scrollTop;
    const covered = next && next.getBoundingClientRect().top <= target.getBoundingClientRect().top;
    return covered ? from - top + index * HEIGHT : null;
  });
  const card: CSSProperties = { position: "sticky", top, height: HEIGHT, background: "Canvas" };
  return (
    <div ref={ref}>
      {names.map((name, i) => (
        <section key={name} data-card={i} style={card}>
          <button type="button">{`${prefix} ${name}`}</button>
          <input aria-label={`${prefix} note ${name}`} />
        </section>
      ))}
    </div>
  );
}

/** A plain link at a place that a header covers. */
function Plain() {
  const ref = useRef<HTMLDivElement>(null);
  useFocusInSight(ref, (target) => target.getBoundingClientRect().top + scrollY);
  return (
    <div ref={ref} style={{ height: 1200 }}>
      <button type="button">Plain</button>
    </div>
  );
}

function App() {
  return (
    <>
      <div style={{ height: 500 }} />
      <Cards prefix="Page" top={60} />
      <Plain />
      <div
        data-panel=""
        data-testid="panel"
        style={{ position: "relative", height: HEIGHT, overflow: "auto" }}
      >
        <Cards prefix="Panel" top={0} />
      </div>
      <div style={{ height: 1200 }} />
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
