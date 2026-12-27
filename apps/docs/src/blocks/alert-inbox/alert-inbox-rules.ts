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
  /** Until when it sleeps. A time that is over has woken it. */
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
  /** Where they come from, each once, that of the newest first. */
  sources: string[];
  runbook: string | undefined;
  events: { at: number; text: string }[];
}

/** How grave it is. One that the page doesn't know counts as a warning: never as nothing. */
export const rankOf = (severity: AlertSeverity): number =>
  severity === "critical" ? 2 : severity === "info" ? 0 : 1;

/** A moment from outside in milliseconds, or nothing if it can't be read. */
export function instant(value: string | number | Date | undefined): number | undefined {
  if (value === undefined) return undefined;
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? time : undefined;
}

/** Whatever isn't closed is open. */
const statusOf = (alert: Alert) => (alert.status === "closed" ? "closed" : "open");
/** Without a key an alarm is only the same as itself. */
const keyOf = (alert: Alert) => alert.key || alert.id;

/**
 * The same alarms as one. It sleeps while one of them does, and wakes early if one comes in that is
 * graver than those that were put to sleep.
 */
export function gather(alerts: readonly Alert[]): AlertGroup[] {
  const same = new Map<string, Alert[]>();
  for (const alert of alerts) {
    const id = `${statusOf(alert)}:${keyOf(alert)}`;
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
      if (rankOf(member.severity) > rankOf(severity)) severity = member.severity;
      count += member.count > 0 ? member.count : 1;
      firstAt = Math.min(firstAt, instant(member.firstAt) ?? firstAt);
      const until = instant(member.sleepUntil);
      if (until === undefined) awake = Math.max(awake, rankOf(member.severity));
      else {
        slept = Math.max(slept, rankOf(member.severity));
        sleepUntil = Math.max(sleepUntil ?? until, until);
      }
      for (const event of member.events ?? []) {
        const at = instant(event.at);
        if (at !== undefined) events.push({ at, text: event.text });
      }
    }
    const lastAt = instant(newest.lastAt) ?? 0;
    return {
      id,
      ids: members.map((member) => member.id),
      key: keyOf(newest),
      title: newest.title,
      severity,
      status: statusOf(newest),
      count,
      firstAt: Number.isFinite(firstAt) ? firstAt : lastAt,
      lastAt,
      owner: members.find((member) => member.owner)?.owner,
      sleepUntil: awake > slept ? undefined : sleepUntil,
      sources: [...new Set(members.map((member) => member.source).filter(Boolean))],
      runbook: members.find((member) => member.runbook)?.runbook,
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

/** The rows of a tab: the gravest first, and those that came in last among equals. */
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
  if (tab === "closed") return rows.sort((a, b) => b.lastAt - a.lastAt);
  return rows.sort((a, b) => rankOf(b.severity) - rankOf(a.severity) || b.firstAt - a.firstAt);
}

/**
 * The rows as they stood: those that were there keep their places, and others follow them. So nothing
 * moves under the pointer when an alarm wakes, comes back or gets graver.
 */
export function inPlace(rows: readonly AlertGroup[], order: readonly string[]): AlertGroup[] {
  const places = new Map(order.map((id, i) => [id, i]));
  const placeOf = (group: AlertGroup) => places.get(group.id) ?? order.length;
  return [...rows].sort((a, b) => placeOf(a) - placeOf(b));
}

/**
 * Which alarms your server has refused, and why. It may answer `{ ok: false, message }` for all, or
 * `{ ok: true, data: { "alarm-7": "Somebody has closed it." } }` for some. Whatever else it says is a yes.
 */
export function refusalsIn(
  answer: unknown,
  ids: readonly string[],
  failed: string,
): Map<string, string> {
  if (typeof answer !== "object" || answer === null || !("ok" in answer)) return new Map();
  const { ok, message, data } = answer as { ok: unknown; message?: unknown; data?: unknown };
  if (ok === false) {
    return new Map(
      ids.map((id) => [id, typeof message === "string" && message ? message : failed]),
    );
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) return new Map();
  return new Map(
    Object.entries(data).filter(
      (entry): entry is [string, string] => ids.includes(entry[0]) && typeof entry[1] === "string",
    ),
  );
}
