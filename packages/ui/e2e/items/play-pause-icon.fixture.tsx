import { PlayPauseIcon } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

export function Player() {
  const [playing, setPlaying] = useState(false);
  return (
    <button type="button" aria-pressed={playing} onClick={() => setPlaying(!playing)}>
      Play
      <PlayPauseIcon size={96} data-testid="pause" />
      <PlayPauseIcon size={96} to="stop" data-testid="stop" />
      <PlayPauseIcon size={96} look="line" data-testid="line" />
    </button>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Player />);
