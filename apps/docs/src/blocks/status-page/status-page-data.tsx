import type { UptimeBarItem, UptimeBarLabels, UptimeStatus } from "glowyx-ui";
import type { OverallStatus, StatusService } from "./status-page-rules";
import { daysWith } from "./status-page-sample";

export const locale = "en-US";

export const text = {
  title: "Service status",
  description: "Whether our shop and its helpers work right now, and what happened lately.",
};

export interface StatusGroup {
  id: string;
  label: string;
  services: readonly (StatusService & {
    /** The oldest first. */
    days: readonly UptimeBarItem[];
    /** The share of the time that it worked in all of `days`, out of 100. */
    uptime?: number | undefined;
  })[];
}

export interface StatusUpdate {
  at: string | number | Date;
  status: string;
  text: string;
}

export interface StatusPageIncident {
  id: string;
  title: string;
  status: string;
  from: string | number | Date;
  to?: string | number | Date | undefined;
  services: readonly string[];
  /** The newest first. */
  updates: readonly StatusUpdate[];
}

export interface StatusWork {
  id: string;
  title: string;
  from: string | number | Date;
  to: string | number | Date;
  services: readonly string[];
}

/** The moment that the sample stands still at. */
export const updatedAt = "2026-12-27T09:00:00Z";

export const groups: readonly StatusGroup[] = [
  {
    id: "shop",
    label: "Shop",
    services: [
      {
        id: "web",
        name: "Web shop",
        status: "up",
        days: daysWith({ 41: { status: "down", value: 12 } }),
        uptime: 99.99,
      },
      {
        id: "checkout",
        name: "Checkout",
        status: "degraded",
        days: daysWith({ 0: { status: "degraded", value: 50 } }),
        uptime: 99.961,
      },
    ],
  },
  {
    id: "helpers",
    label: "Behind the shop",
    services: [
      {
        id: "mail",
        name: "Receipts by email",
        status: "up",
        days: daysWith({
          12: { status: "degraded", value: 40 },
          33: { status: "maintenance", value: 60 },
        }),
        uptime: 99.969,
      },
    ],
  },
];

export const incidents: readonly StatusPageIncident[] = [
  {
    id: "slow-checkout",
    title: "Checkout takes longer than usual",
    status: "monitoring",
    from: "2026-12-27T08:10:00Z",
    services: ["checkout"],
    updates: [
      {
        at: "2026-12-27T08:55:00Z",
        status: "monitoring",
        text: "The bank answers quickly again. We keep watching.",
      },
      {
        at: "2026-12-27T08:20:00Z",
        status: "identified",
        text: "Our bank answers slowly. Orders still go through.",
      },
    ],
  },
  {
    id: "mail-late",
    title: "Receipts came late",
    status: "resolved",
    from: "2026-12-15T13:00:00Z",
    to: "2026-12-15T13:40:00Z",
    services: ["mail"],
    updates: [
      {
        at: "2026-12-15T13:40:00Z",
        status: "resolved",
        text: "All receipts have gone out.",
      },
    ],
  },
  {
    id: "shop-down",
    title: "The shop could not be reached",
    status: "resolved",
    from: "2026-11-16T04:02:00Z",
    to: "2026-11-16T04:14:00Z",
    services: ["web"],
    updates: [
      {
        at: "2026-11-16T04:14:00Z",
        status: "resolved",
        text: "A second server has taken over.",
      },
    ],
  },
];

export const planned: readonly StatusWork[] = [
  {
    id: "move",
    title: "We move the mail to a new home",
    from: "2027-01-12T21:00:00Z",
    to: "2027-01-12T22:00:00Z",
    services: ["mail"],
  },
];

export const labels = {
  updated: "Updated",
  /** In place of the answer once the figures are old. */
  stale: "We don't know how it is right now",
  lastHeard: (ago: string, answer: string) => `Last heard ${ago}: ${answer}.`,
  noAge: "Nobody knows how old these figures are.",
  incidents: "Incidents",
  noIncidents: "No incident has been reported lately.",
  planned: "Planned work",
  goingOn: "Going on now",
  tell: "Tell me",
  affected: (list: string) => `Affects ${list}`,
  course: (count: number, written: string) =>
    count === 1 ? "Course in 1 step" : `Course in ${written} steps`,
  uptime: (share: string, days: number, written: string) =>
    days === 1 ? `Worked ${share} of the day` : `Worked ${share} of ${written} days`,
  days: (name: string) => `${name}: the last days`,
  overall: {
    up: "All systems work",
    degraded: "Something is slow or faulty",
    partial: "Part of it is down",
    down: "Everything is down",
    maintenance: "Planned work is going on",
    none: "We can't tell whether all of it works",
  } satisfies Record<OverallStatus, string>,
  states: {
    up: "Working",
    degraded: "Slow or faulty",
    down: "Down",
    maintenance: "Planned work",
    none: "No data",
  } satisfies Record<UptimeStatus, string>,
  incident: {
    investigating: "Looking into it",
    identified: "Cause found",
    monitoring: "Watching it",
    resolved: "Resolved",
  } as Readonly<Record<string, string>>,
  bar: {
    today: "Today",
    noData: "No data",
    words: {
      time: "Time",
      status: "Status",
      value: "Time affected",
      note: "Note",
      hint: "Point at a bar to select it",
      select: (name: string) => `Select ${name}`,
      deselect: (name: string) => `Deselect ${name}`,
      start: (count: number, written: string) =>
        count === 1 ? "1 day ago" : `${written} days ago`,
      summary: (_: number, written: string, parts: string) => `${written} in all: ${parts}.`,
    } satisfies UptimeBarLabels,
  },
};
