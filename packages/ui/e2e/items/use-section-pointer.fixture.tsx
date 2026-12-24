import { type CSSProperties, useCallback, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";
import { useSectionPointer } from "../../src/hooks/use-section-pointer.js";

const fill: CSSProperties = { position: "absolute", inset: 0, zIndex: -10, pointerEvents: "none" };

/** Writes what it hears into the page, once when it hears the same again: Firefox enters, then moves. */
function Background() {
  const ref = useRef<HTMLDivElement>(null);
  const [said, setSaid] = useState<string[]>([]);
  const say = useCallback(
    (text: string) => setSaid((before) => (before.at(-1) === text ? before : [...before, text])),
    [],
  );
  const whole = (x: number, y: number) => `${Math.round(x)},${Math.round(y)}`;
  useSectionPointer(
    ref,
    {
      onMove: (x, y) => say(`move ${whole(x, y)}`),
      onPress: (x, y) => say(`press ${whole(x, y)}`),
      onLeave: () => say("leave"),
    },
    true,
  );
  return (
    <div ref={ref} style={fill}>
      {createPortal(<output data-testid="said">{said.join(" | ")}</output>, document.body)}
    </div>
  );
}

function App() {
  return (
    <>
      <div style={{ height: 1600 }}>
        <section
          data-slot="backdrop"
          data-testid="section"
          style={{
            position: "relative",
            isolation: "isolate",
            margin: "100px 0 0 50px",
            width: 400,
            height: 300,
            transform: "scale(0.5)",
            transformOrigin: "0 0",
          }}
        >
          <div style={{ position: "absolute", inset: 0, zIndex: -1, pointerEvents: "none" }}>
            <Background />
          </div>
          <button type="button" style={{ position: "absolute", top: 100, left: 100 }}>
            Book a table
          </button>
        </section>
      </div>
      {createPortal(
        <div
          data-testid="dialog"
          style={{
            position: "fixed",
            top: 200,
            left: 100,
            width: 80,
            height: 40,
            background: "tan",
          }}
        />,
        document.body,
      )}
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
