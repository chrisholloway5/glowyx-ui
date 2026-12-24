import { CopyCheckIcon } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

export function Switched() {
  const [on, setOn] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setOn(!on)}>
        Switch
      </button>
      {(["sheets", "link", "clipboard"] as const).map((shape) => (
        <CopyCheckIcon
          key={shape}
          shape={shape}
          on={on}
          weight="bold"
          size={96}
          data-testid={shape}
        />
      ))}
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Switched />);
