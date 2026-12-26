import { IntervalTimer, type IntervalTimerPhase } from "glowyx-ui";

const phases: IntervalTimerPhase[] = [
  { id: "warm-up", label: "Warm-up", seconds: 120, tone: "warning", only: "first" },
  { id: "squats", label: "Squats", seconds: 45, tone: "brand", description: "Heels on the floor" },
  { id: "breathe", label: "Breathe", seconds: 15 },
  { id: "plank", label: "Plank", seconds: 45, tone: "brand", description: "Back straight" },
  { id: "rest", label: "Rest", seconds: 30, only: "between" },
  { id: "cool-down", label: "Cool-down", seconds: 90, tone: "info", only: "last" },
];

export default function IntervalTimerPlanExample() {
  return (
    <IntervalTimer
      aria-label="Legs and back"
      phases={phases}
      rounds={3}
      countIn={0}
      defaultState={{ startedAt: null, elapsed: 130 }}
    />
  );
}
