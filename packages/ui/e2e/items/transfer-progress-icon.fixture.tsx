import { TransferProgressIcon, type TransferProgressIconProps } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const states = ["waiting", "running", "paused", "done", "failed"] as const;

export function Transfer() {
  const [state, setState] = useState<TransferProgressIconProps["state"]>("running");
  return (
    <div>
      {states.map((name) => (
        <button key={name} type="button" onClick={() => setState(name)}>
          {name}
        </button>
      ))}
      <TransferProgressIcon data-testid="known" state={state} value={0.4} size={96} />
      <TransferProgressIcon data-testid="unknown" state={state} size={96} />
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Transfer />);
