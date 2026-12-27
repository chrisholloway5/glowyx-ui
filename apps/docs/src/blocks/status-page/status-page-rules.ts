import type { UptimeStatus } from "glowyx-ui";

export interface StatusService {
  id: string;
  name: string;
  status: UptimeStatus;
}

export interface StatusIncident {
  /** `"resolved"` is over. Every other counts as open. */
  status: string;
}

/** How the whole stands: `"up"`, `"degraded"`, `"partial"`, `"down"`, `"maintenance"` or `"none"`. */
export type OverallStatus = UptimeStatus | "partial";

const english: Record<OverallStatus, string> = {
  up: "All systems work",
  degraded: "Something is slow or faulty",
  partial: "Part of it is down",
  down: "Everything is down",
  maintenance: "Planned work is going on",
  none: "We can't tell whether all of it works",
};

/** A state that this page doesn't know is one that nothing is known of. */
export const knownStatus = (status: UptimeStatus): UptimeStatus =>
  status !== ("partial" as string) && Object.hasOwn(english, status) ? status : "none";

/**
 * The answer at the top of a status page, worked out from the rows. It can't be set by hand to
 * something better: an open incident keeps it from saying that all works, or that it is only planned work.
 */
export function overallOf(
  groups: readonly { services: readonly StatusService[] }[],
  incidents: readonly StatusIncident[] = [],
  words: Partial<Record<OverallStatus, string>> = {},
  /** Whether planned work is going on, whatever the rows say. */
  isWorkedOn = false,
): { status: OverallStatus; text: string } {
  const all = groups.flatMap(({ services }) => services.map(({ status }) => knownStatus(status)));
  const down = all.filter((status) => status === "down").length;
  const open = incidents.some(({ status }) => status !== "resolved");
  const status: OverallStatus =
    down > 0
      ? down === all.length
        ? "down"
        : "partial"
      : open || all.includes("degraded")
        ? "degraded"
        : all.length === 0 || all.includes("none")
          ? "none"
          : isWorkedOn || all.includes("maintenance")
            ? "maintenance"
            : "up";
  return { status, text: words[status] ?? english[status] };
}

/** A share of a hundred, cut off after two places and never rounded up: 99.996 is "99.99". */
export function shareBelow(percent: number): number {
  // As much as a computer is wrong by, so that 99.9 stays 99.9.
  return Math.floor(percent * 100 + 1e-7) / 100;
}
