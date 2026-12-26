// Dots in each movement, and behind words that wrap: dots-loader.spec.ts looks at where they are.
import { DotsLoader } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function App() {
  return (
    <div>
      {(["fade", "bounce", "scale", "slide"] as const).map((variant) => (
        <div key={variant}>
          <DotsLoader variant={variant} size="lg" count={5} data-testid={variant} />
          <p style={{ fontSize: 50, lineHeight: "80px" }}>
            Saving
            <DotsLoader variant={variant} inline data-testid={`${variant}-inline`} />
          </p>
        </div>
      ))}
      <p data-testid="wrapping" style={{ fontSize: 20 }}>
        A long name for a file
        <DotsLoader inline data-testid="wrapped" />
      </p>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
