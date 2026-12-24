import { LocalTime } from "glowyx-ui";

export default function LocalTimeClock() {
  return (
    <div className="w-full max-w-xs rounded-lg border border-border bg-card p-5 text-card-foreground">
      <p className="text-muted-foreground text-sm">Our support answers until 18:00</p>
      <LocalTime live timeZone="Europe/Lisbon" size="lg" className="mt-1 block" />
    </div>
  );
}
