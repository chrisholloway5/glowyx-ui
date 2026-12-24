import { BellToggleIcon, Button, EyeToggleIcon, MicToggleIcon } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

export function MuteButton() {
  const [muted, setMuted] = useState(true);
  return (
    <Button
      aria-label="Mute"
      aria-pressed={muted}
      onClick={() => setMuted(!muted)}
      style={{ width: 160, height: 160, borderRadius: 0, background: "rgb(200, 0, 0)" }}
    >
      <MicToggleIcon invert size={120} style={{ color: "rgb(255, 255, 255)" }} data-testid="mic" />
    </Button>
  );
}

export function Switched() {
  const [on, setOn] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setOn(!on)}>
        Switch
      </button>
      <BellToggleIcon size={48} on={on} data-testid="bell" />
      <EyeToggleIcon size={48} lid on={on} data-testid="eye" />
      <MicToggleIcon size={48} on={on} level={0.5} data-testid="level" />
    </div>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <div>
      <MuteButton />
      <Switched />
    </div>,
  );
}
