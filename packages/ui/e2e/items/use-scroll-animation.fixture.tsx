import { type RefObject, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  type ScrollAnimationOptions,
  useScrollAnimation,
} from "../../src/hooks/use-scroll-animation.js";

const frames = [{ opacity: 0, transform: "translateX(-100px)" }, { opacity: 1 }];

function Bar({ name, ...options }: ScrollAnimationOptions & { name: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useScrollAnimation(ref, frames, options);
  return (
    <p ref={ref} data-testid={name} style={{ height: 100, margin: 0 }}>
      {name}
    </p>
  );
}

/** Stuck to the top, so it goes by the runway around it. */
function Stuck() {
  const runway = useRef<HTMLDivElement>(null);
  return (
    <div ref={runway} style={{ height: 1000 }}>
      <div style={{ position: "sticky", top: 0 }}>
        <Bar name="stuck" subject={runway as RefObject<HTMLDivElement>} />
      </div>
    </div>
  );
}

function App() {
  return (
    <>
      <div style={{ height: 1000 }} />
      <Bar name="page" />
      <div style={{ overflow: "hidden" }}>
        <Bar name="hidden" />
      </div>
      <Stuck />
      <div data-testid="panel" style={{ height: 200, overflow: "auto" }}>
        <div style={{ height: 400 }} />
        <Bar name="panel-bar" to="center" />
        <div style={{ height: 400 }} />
      </div>
      <div style={{ height: 1000 }} />
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
