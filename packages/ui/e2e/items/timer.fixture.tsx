import { Timer, TimerDisplay, TimerReset, TimerStart } from "glowyx-ui";
import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root") as HTMLElement).render(
  <main style={{ display: "grid", gap: 40, justifyItems: "start" }}>
    <Timer aria-label="Tenths" interval="tenth">
      <TimerDisplay />
      <TimerStart />
      <TimerReset />
    </Timer>
    <Timer aria-label="Long" variant="ring" size="sm" mode="down" duration={360_000} />
    <Timer aria-label="Ring" variant="ring" mode="down" duration={4} />
  </main>,
);
