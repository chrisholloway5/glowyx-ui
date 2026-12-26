// All twelve at their boldest: animated-arrows.spec.ts looks where their lines go while they move.
import * as library from "glowyx-ui";
import { createRoot } from "react-dom/client";

const names = [
  "ArrowRight",
  "ArrowLeft",
  "ArrowUp",
  "ArrowDown",
  "ArrowUpRight",
  "ExternalLink",
  "CornerDownLeft",
  "ChevronRight",
  "ChevronDown",
  "ChevronsUpDown",
  "ArrowLeftRight",
  "ArrowUpDown",
] as const;

function App() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 20, padding: 20 }}>
      {names.map((name) => {
        const Icon = library[`Animated${name}Icon`];
        return <Icon key={name} size={96} weight="bold" data-testid={name} />;
      })}
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
