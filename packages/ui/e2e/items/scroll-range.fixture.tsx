import { createRoot } from "react-dom/client";
import { findScroller, placeInView, rangeProgress } from "../../src/lib/scroll-range.js";

declare global {
  interface Window {
    /** What the functions say of the element with this test id. */
    placeOf: (name: string, axis?: "x" | "y") => { progress: number; scroller: string | null };
  }
}

window.placeOf = (name, axis = "y") => {
  const element = document.querySelector(`[data-testid="${name}"]`);
  if (!element) throw new Error(`no ${name}`);
  const scroller = findScroller(element, axis);
  const place = placeInView(element, scroller, axis);
  return {
    progress: place ? rangeProgress(place.box, place.view, "enter", "leave") : -1,
    scroller: scroller && (scroller as HTMLElement).id,
  };
};

const moved = { transform: "translateY(70px) scale(0.5)" };

function App() {
  return (
    <>
      <div style={{ height: 500 }} />
      {/* Its overflow-y is auto too, by CSS's rules, though it never scrolls that way. */}
      <div id="row" style={{ overflowX: "auto", height: 200 }}>
        <div style={{ display: "flex", width: 3000 }}>
          <p data-testid="still" style={{ width: 200, height: 100, margin: 0 }} />
          <p data-testid="moved" style={{ width: 200, height: 100, margin: 0, ...moved }} />
          <p
            data-testid="nudged"
            style={{ width: 200, height: 100, margin: 0, translate: "0 40px" }}
          />
          <p style={{ width: 200, height: 100, margin: 0, position: "relative" }}>
            <span
              data-testid="inside"
              style={{ display: "block", width: 200, height: 100, ...moved }}
            />
          </p>
        </div>
      </div>
      <div id="box" style={{ height: 200, overflow: "auto", border: "3px solid" }}>
        <div style={{ height: 300 }} />
        <p data-testid="still-in-box" style={{ height: 50, margin: 0 }} />
        <p data-testid="moved-in-box" style={{ height: 50, margin: "-50px 0 0", ...moved }} />
        <div style={{ height: 300 }} />
      </div>
      <div style={{ transform: "scale(0.5)" }}>
        <div id="small" style={{ height: 200, overflow: "auto", border: "3px solid" }}>
          <div style={{ height: 300 }} />
          <p data-testid="still-in-small" style={{ height: 50, margin: 0 }} />
          <p data-testid="moved-in-small" style={{ height: 50, margin: "-50px 0 0", ...moved }} />
          <div style={{ height: 300 }} />
        </div>
      </div>
      <div style={{ height: 2000 }} />
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
