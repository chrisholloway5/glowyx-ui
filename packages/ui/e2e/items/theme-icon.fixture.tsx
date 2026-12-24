import { ThemeIcon } from "glowyx-ui";
import { createRoot } from "react-dom/client";

export function Icons() {
  return (
    <div>
      <ThemeIcon data-testid="follows" />
      <ThemeIcon shows="next" data-testid="next" />
      <ThemeIcon theme="light" data-testid="light" />
      <ThemeIcon theme="dark" data-testid="dark" />
      <ThemeIcon theme="system" data-testid="system" />
      <div className="dark">
        <ThemeIcon data-testid="in-a-dark-part" />
      </div>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Icons />);
