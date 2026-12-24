import { SearchCloseIcon } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

export function Searching() {
  const [on, setOn] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setOn(!on)}>
        Switch
      </button>
      <SearchCloseIcon size={96} on={on} data-testid="cross" />
      <SearchCloseIcon size={96} on={on} to="back" data-testid="back" />
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Searching />);
