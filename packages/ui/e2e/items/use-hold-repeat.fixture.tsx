// A real pointer: what it takes the focus from, and the click that comes after a hold.
import { useHoldRepeat } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

declare global {
  interface Window {
    /** How often it has run. What is drawn comes a moment later. */
    runs: number;
  }
}
window.runs = 0;

function Page() {
  const [count, setCount] = useState(0);
  const run = () => {
    window.runs += 1;
    setCount(window.runs);
  };
  const more = useHoldRepeat(run, { delay: 200, every: 40 });
  return (
    <main>
      <input aria-label="Name" />
      <button type="button" {...more}>
        More
      </button>
      <output>{count}</output>
      <p style={{ marginTop: 200 }}>Elsewhere</p>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
