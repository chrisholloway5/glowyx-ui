import { ProgressRing } from "glowyx-ui";

export default function ProgressRingBasic() {
  return (
    <ProgressRing
      label="Reading goal for June"
      rings={[{ id: "pages", label: "Pages read", value: 312, goal: 400, unit: "pages" }]}
      locale="en-US"
      className="w-full max-w-sm"
    />
  );
}
