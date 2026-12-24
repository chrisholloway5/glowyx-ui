import { RepeatModeIcon, ShuffleToggleIcon, Toggle } from "glowyx-ui";
import { createRoot } from "react-dom/client";

export function Player() {
  return (
    <div style={{ background: "var(--background)", color: "var(--foreground)" }}>
      <RepeatModeIcon size={96} data-testid="off" />
      <RepeatModeIcon size={96} mode="all" data-testid="all" />
      <Toggle aria-label="Shuffle">
        <ShuffleToggleIcon size={96} data-testid="shuffle" />
      </Toggle>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Player />);
