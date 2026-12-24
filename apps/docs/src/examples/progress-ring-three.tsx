import { ProgressRing } from "glowyx-ui";

export default function ProgressRingThree() {
  return (
    <ProgressRing
      label="Today"
      rings={[
        { id: "move", label: "Move", value: 52, goal: 40, unit: "minutes" },
        { id: "focus", label: "Focus", value: 3, goal: 4, unit: "hours" },
        { id: "rest", label: "Rest", value: 7.5, goal: 8, unit: "hours" },
      ]}
      size="lg"
      thickness="thick"
      locale="en-US"
      className="w-full max-w-md"
    />
  );
}
