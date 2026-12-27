import type { UptimeBarItem, UptimeStatus } from "glowyx-ui";

const day = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const END = Date.UTC(2026, 11, 27);

/** Ninety days up to 27 December 2026, all of them up but for those named by their distance. */
export function daysWith(
  faults: Readonly<Record<number, { status: UptimeStatus; value: number }>> = {},
): UptimeBarItem[] {
  return Array.from({ length: 90 }, (_, i) => {
    const ago = 89 - i;
    const at = END - ago * 86_400_000;
    return {
      id: new Date(at).toISOString().slice(0, 10),
      label: day.format(at),
      status: faults[ago]?.status ?? "up",
      value: faults[ago]?.value ?? null,
    };
  });
}
