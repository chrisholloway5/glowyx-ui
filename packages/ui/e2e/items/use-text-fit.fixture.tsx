// What useTextFit does in a real layout, for use-text-fit.spec.ts.
import { useTextFit } from "glowyx-ui";
import { createRoot } from "react-dom/client";

declare global {
  interface Window {
    /** Every size that was drawn. */
    sizes: number[];
  }
}
window.sizes = [];

function Loop() {
  const { ref, fontSize } = useTextFit({ max: 2000, onFit: ({ size }) => window.sizes.push(size) });
  return (
    <div data-testid="loop">
      <p ref={ref} style={{ fontSize, margin: 0, whiteSpace: "nowrap", lineHeight: 1 }}>
        Hall
      </p>
    </div>
  );
}

function Spaced() {
  const { ref, boxRef, fontSize } = useTextFit({ min: 10 });
  return (
    <div
      ref={boxRef}
      data-testid="spaced"
      style={{ width: 400, padding: "0 20px", border: "2px solid", boxSizing: "border-box" }}
    >
      <div>
        <p
          ref={ref}
          id="spaced"
          style={{ fontSize, margin: 0, whiteSpace: "nowrap", letterSpacing: 4 }}
        >
          Spaced out
        </p>
      </div>
    </div>
  );
}

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <main>
      <Spaced />
      <Loop />
    </main>,
  );
