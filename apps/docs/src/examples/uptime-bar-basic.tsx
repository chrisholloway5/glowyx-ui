import { UptimeBar, type UptimeBarItem } from "glowyx-ui";

const day = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "long", timeZone: "UTC" });
const trouble: Record<number, Partial<UptimeBarItem>> = {
  12: { status: "down", value: 45, note: "Sign-in failed" },
  47: { status: "maintenance", value: 120, note: "Planned database upgrade" },
  81: { status: "degraded", value: 130, note: "Slow uploads" },
};
const days: UptimeBarItem[] = Array.from({ length: 90 }, (_, i) => {
  const label = day.format(Date.UTC(2026, 8, 1 + i));
  return { id: `${i}`, label, status: i < 4 ? "none" : "up", ...(trouble[i] ?? {}) };
});

export default function UptimeBarBasic() {
  return (
    <UptimeBar
      label="File uploads"
      showLabel
      items={days}
      endLabel="29 November"
      uptimeText="99.96% in 90 days"
      locale="en-US"
      className="max-w-2xl"
    />
  );
}
