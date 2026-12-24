import { SendStopIcon, type SendStopIconProps } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const states = ["send", "voice", "waiting", "stop"] as const;

export function Answer() {
  const [state, setState] = useState<SendStopIconProps["state"]>("send");
  return (
    <div>
      {states.map((name) => (
        <button key={name} type="button" onClick={() => setState(name)}>
          {name}
        </button>
      ))}
      <SendStopIcon data-testid="icon" state={state} size={96} weight="bold" />
      <SendStopIcon data-testid="forward" arrow="forward" size={96} />
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Answer />);
