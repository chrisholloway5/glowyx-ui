import { UptimeBar, type UptimeBarItem } from "glowyx-ui";

const services = ["Website", "Sign-in", "Payments"];
const history = (service: number): UptimeBarItem[] =>
  Array.from({ length: 90 }, (_, i) => ({
    id: `${i}`,
    label: `Day ${i + 1}`,
    status: (i * 7 + service * 31) % 43 === 0 ? "degraded" : "up",
  }));

export default function UptimeBarPage() {
  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <p className="text-muted-foreground text-sm">
        A full bar is a day without trouble. A shorter one with a notch is a day that was slow.
      </p>
      <ul className="flex flex-col gap-4">
        {services.map((name, i) => (
          <li key={name} className="min-w-0">
            <UptimeBar label={name} showLabel size="sm" items={history(i)} locale="en-US" />
          </li>
        ))}
      </ul>
    </div>
  );
}
