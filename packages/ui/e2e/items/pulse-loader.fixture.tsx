// Each loader in a box of its own size that scrolls: pulse-loader.spec.ts looks whether it ever has to.
import { PulseLoader } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function App() {
  return (
    <div style={{ display: "flex", gap: 40, padding: 40 }}>
      {(["ripple", "breathe", "orbit", "radar"] as const).map((variant) => (
        <div
          key={variant}
          data-testid={variant}
          style={{ width: 96, height: 96, overflow: "auto", display: "flex" }}
        >
          <PulseLoader variant={variant} rings={3} className="size-24">
            <b data-testid={`${variant}-child`}>MO</b>
          </PulseLoader>
        </div>
      ))}
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
