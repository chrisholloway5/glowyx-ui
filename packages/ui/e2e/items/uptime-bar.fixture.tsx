import { UptimeBar, type UptimeBarItem } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const days: UptimeBarItem[] = Array.from({ length: 90 }, (_, i) => ({
  id: `${i}`,
  label: `Day ${i + 1}`,
  status: i === 89 ? "down" : "up",
}));

createRoot(document.getElementById("root") as HTMLElement).render(
  <>
    <UptimeBar data-testid="ltr" label="Website" items={days} locale="en-US" />
    <div dir="rtl">
      <UptimeBar data-testid="rtl" label="Mail" items={days} locale="en-US" />
    </div>
  </>,
);
