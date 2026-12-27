import { AccessGate, AccessProvider } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Gates() {
  const [sent, setSent] = useState(0);
  return (
    <AccessProvider check={() => "Only owners can do this"}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSent((count) => count + 1);
        }}
      >
        <input aria-label="Name" />
        <AccessGate can="save" refused="disable">
          <button type="submit">Save</button>
        </AccessGate>
      </form>
      <output>{sent}</output>
    </AccessProvider>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Gates />);
