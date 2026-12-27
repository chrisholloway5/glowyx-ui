import { UptimeBar, type UptimeBarItem } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const days: UptimeBarItem[] = Array.from({ length: 90 }, (_, i) => ({
  id: `${i}`,
  label: `Day ${i + 1}`,
  status: i === 89 ? "down" : "up",
}));
const pick = () => {};

createRoot(document.getElementById("root") as HTMLElement).render(
  <>
    <UptimeBar data-testid="ltr" label="Website" items={days} locale="en-US" />
    <div dir="rtl">
      <UptimeBar data-testid="rtl" label="Mail" items={days} locale="en-US" />
    </div>
    <UptimeBar
      data-testid="share"
      label="Uploads"
      items={days}
      endLabel="29 November"
      uptimeText="99.96% uptime"
      value="89"
      onValueChange={pick}
      locale="en-US"
    />
    {(["sm", "md", "lg"] as const).flatMap((size) =>
      [undefined, pick].flatMap((onValueChange) =>
        [days, []].map((items) => (
          <UptimeBar
            key={`${size} ${!!onValueChange} ${items.length}`}
            data-height={`${size} ${!!onValueChange}`}
            label="Payments"
            items={items}
            loading={items.length === 0}
            size={size}
            onValueChange={onValueChange}
            locale="en-US"
          />
        )),
      ),
    )}
  </>,
);
