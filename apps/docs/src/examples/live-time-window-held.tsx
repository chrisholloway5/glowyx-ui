import { LiveTimeWindow } from "glowyx-ui";

export default function LiveTimeWindowHeld() {
  return (
    <LiveTimeWindow
      // Two moments, held still: a night that somebody looks into.
      defaultValue={{
        from: Date.parse("2026-12-23T23:30:00Z"),
        to: Date.parse("2026-12-24T00:30:00Z"),
      }}
      earliest={Date.parse("2026-12-01T00:00:00Z")}
      locale="en-US"
      timeZone="UTC"
    />
  );
}
