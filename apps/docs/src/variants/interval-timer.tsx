import { IntervalTimer } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/interval-timer.ts";

const passed = { ready: 0, running: 5, paused: 62, done: 185 };

export default function IntervalTimerVariant({ size, state }: CombinationOf<typeof item>) {
  const timer = (
    <IntervalTimer
      aria-label="Intervals"
      size={size}
      rounds={3}
      phases={[
        { id: "work", label: "Work", seconds: 40, tone: "brand", description: "Push-ups" },
        { id: "rest", label: "Rest", seconds: 20 },
      ]}
      defaultRunning={state === "running"}
      defaultState={{ startedAt: null, elapsed: passed[state] }}
    />
  );
  const place = { md: "w-80", lg: "w-120", full: "h-160 w-150" };
  return <div className={`${place[size]} max-w-full`}>{timer}</div>;
}
