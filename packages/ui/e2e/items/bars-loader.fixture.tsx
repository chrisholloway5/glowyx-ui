// Bars that can be paused: bars-loader.spec.ts looks at how high they are.
import { BarsLoader } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function App() {
  const [paused, setPaused] = useState(false);
  return (
    <div style={{ display: "flex", gap: 40, padding: 40 }}>
      <button type="button" onClick={() => setPaused(!paused)}>
        {paused ? "Play" : "Pause"}
      </button>
      {(["wave", "center", "fade", "level"] as const).map((variant) => (
        <BarsLoader
          key={variant}
          variant={variant}
          size="lg"
          paused={paused}
          data-testid={variant}
        />
      ))}
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
