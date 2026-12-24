import { Timer } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/timer.ts";

const elapsed = { idle: 0, running: 540, paused: 540, finished: 1500 };

export default function TimerVariant({ variant, mode, size, state }: CombinationOf<typeof item>) {
  return (
    <Timer
      aria-label={`Timer, ${variant}, ${mode}, ${size}, ${state}`}
      variant={variant}
      mode={mode}
      size={size}
      duration={mode === "down" ? 1500 : undefined}
      elapsed={elapsed[state]}
      defaultRunning={state === "running"}
    />
  );
}
