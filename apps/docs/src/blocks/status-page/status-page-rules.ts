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
  none: "We can't tell about every service",
};

/**
 * The answer at the top of a status page, worked out from the rows. It can't be set by hand to
 * something better: an open incident keeps it from saying that all works.
 */
export function overallOf(
  groups: readonly { services: readonly StatusService[] }[],
  incidents: readonly StatusIncident[] = [],
  words: Partial<Record<OverallStatus, string>> = {},
): { status: OverallStatus; text: string } {
  const all = groups.flatMap(({ services }) => services.map(({ status }) => status));
  const down = all.filter((status) => status === "down").length;
  const open = incidents.some(({ status }) => status !== "resolved");
  const status: OverallStatus =
    down > 0
      ? down === all.length
        ? "down"
        : "partial"
      : all.includes("degraded")
        ? "degraded"
        : all.includes("maintenance")
          ? "maintenance"
          : all.length === 0 || all.includes("none")
            ? "none"
            : open
              ? "degraded"
              : "up";
  return { status, text: words[status] ?? english[status] };
}

/** A share of a hundred, cut off after two places and never rounded up: 99.996 is "99.99". */
export function shareBelow(percent: number): number {
  return Math.floor(Math.round(percent * 1_000_000) / 10_000) / 100;
}
