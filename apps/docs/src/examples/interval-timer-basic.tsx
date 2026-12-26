import { IntervalTimer } from "glowyx-ui";

export default function IntervalTimerBasic() {
  return (
    <IntervalTimer
      aria-label="Intervals"
      rounds={8}
      phases={[
        { id: "work", label: "Work", seconds: 40, tone: "brand" },
        { id: "rest", label: "Rest", seconds: 20 },
      ]}
    />
  );
}
