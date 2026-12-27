export type AlertSeverity = "critical" | "warning" | "info";

export interface AlertEvent {
  at: string | number | Date;
  text: string;
}

export interface Person {
  id: string;
  name: string;
}

export interface Alert {
  id: string;
  /** What makes two alarms the same one. Those with one key are gathered into one row. */
  key: string;
  title: string;
  severity: AlertSeverity;
  status: "open" | "closed";
  /** How often it has come in. */
  count: number;
  firstAt: string | number | Date;
  lastAt: string | number | Date;
  owner?: Person | undefined;
  sleepUntil?: string | number | Date | undefined;
  source: string;
  /** Where it is written what helps: a web address. */
  runbook?: string | undefined;
  events: readonly AlertEvent[];
}

export interface AlertGroup {
  /** One per key among the open ones, and one among the closed ones. */
  id: string;
  /** The alarms that are in it, the newest first. */
  ids: string[];
  key: string;
  title: string;
  severity: AlertSeverity;
  status: "open" | "closed";
  count: number;
  firstAt: number;
  lastAt: number;
  owner: Person | undefined;
  /** Until when it sleeps, or slept. */
  sleepUntil: number | undefined;
  source: string;
  runbook: string | undefined;
  events: { at: number; text: string }[];
}

const rank: Record<AlertSeverity, number> = { info: 0, warning: 1, critical: 2 };

/** A moment from outside in milliseconds, or nothing if it can't be read. */
export function instant(value: string | number | Date | undefined): number | undefined {
  if (value === undefined) return undefined;
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? time : undefined;
}

/**
 * The same alarms as one. It sleeps while one of them does, and wakes early if one comes in that is
 * graver than those that were put to sleep.
 */
export function gather(alerts: readonly Alert[]): AlertGroup[] {
  const same = new Map<string, Alert[]>();
  for (const alert of alerts) {
    const id = `${alert.status}:${alert.key}`;
    const members = same.get(id);
    if (members) members.push(alert);
    else same.set(id, [alert]);
  }
  return [...same].map(([id, members]) => {
    members.sort((a, b) => (instant(b.lastAt) ?? 0) - (instant(a.lastAt) ?? 0));
    const newest = members[0] as Alert;
    let { severity } = newest;
    let count = 0;
    let firstAt = Number.POSITIVE_INFINITY;
    let sleepUntil: number | undefined;
    let slept = -1;
    let awake = -1;
    const events: AlertGroup["events"] = [];
    for (const member of members) {
      if (rank[member.severity] > rank[severity]) severity = member.severity;
      count += member.count > 0 ? member.count : 1;
      firstAt = Math.min(firstAt, instant(member.firstAt) ?? firstAt);
      const until = instant(member.sleepUntil);
      if (until === undefined) awake = Math.max(awake, rank[member.severity]);
      else {
        slept = Math.max(slept, rank[member.severity]);
        sleepUntil = Math.max(sleepUntil ?? until, until);
      }
      for (const event of member.events) {
        const at = instant(event.at);
        if (at !== undefined) events.push({ at, text: event.text });
      }
    }
    const lastAt = instant(newest.lastAt) ?? 0;
    return {
      id,
      ids: members.map((member) => member.id),
      key: newest.key,
      title: newest.title,
      severity,
      status: newest.status,
      count,
      firstAt: Number.isFinite(firstAt) ? firstAt : lastAt,
      lastAt,
      owner: members.find((member) => member.owner)?.owner,
      sleepUntil: awake > slept ? undefined : sleepUntil,
      source: newest.source,
      runbook: newest.runbook,
      events: events.sort((a, b) => b.at - a.at),
    };
  });
}

export type InboxTab = "open" | "mine" | "asleep" | "closed";

export const isAsleep = (group: AlertGroup, now: number) =>
  group.status === "open" && group.sleepUntil !== undefined && group.sleepUntil > now;

/** It was put to sleep and the time is over. */
export const hasWoken = (group: AlertGroup, now: number) =>
  group.status === "open" && group.sleepUntil !== undefined && group.sleepUntil <= now;

/**
 * The rows of a tab. The gravest stand first, and those that came in last among equals. One that
 * wakes goes to the end, so that nothing moves under the pointer.
 */
export function rowsOf(
  groups: readonly AlertGroup[],
  tab: InboxTab,
  me: string,
  now: number,
): AlertGroup[] {
  const rows = groups.filter((group) => {
    if (tab === "closed") return group.status === "closed";
    if (group.status === "closed") return false;
    if (tab === "asleep") return isAsleep(group, now);
    return !isAsleep(group, now) && (tab === "open" || group.owner?.id === me);
  });
  const woken = (group: AlertGroup) => (hasWoken(group, now) ? (group.sleepUntil as number) : 0);
  if (tab === "closed") return rows.sort((a, b) => b.lastAt - a.lastAt);
  return rows.sort(
    (a, b) => woken(a) - woken(b) || rank[b.severity] - rank[a.severity] || b.firstAt - a.firstAt,
  );
}

/** An address that may stand in a link: of the web, or of this site. */
export function safeLink(address: string | undefined): string | undefined {
  return address && /^(https?:\/\/|\/(?![/\\])|#)/i.test(address) ? address : undefined;
}
