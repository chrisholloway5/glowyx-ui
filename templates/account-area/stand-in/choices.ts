import {
  type Appearance,
  appearance as firstAppearance,
} from "@/components/settings-appearance/settings-appearance-data";
import {
  groups,
  locks,
  ways,
} from "@/components/settings-notifications/settings-notifications-data";
import { site } from "@/content/site";
import type { ChoiceService } from "@/lib/acts";
import { present, Refused, wordsIn } from "./common";
import { served } from "./one-by-one";
import { DAY, HOUR } from "./sample";

const rows = groups.flatMap((group) => group.rows);
const isTick = (row: string, way: string) =>
  rows.some(({ id, without = [] }) => id === row && !without.includes(way)) &&
  ways.some(({ id }) => id === way) &&
  !locks.some((lock) => lock.row === row && lock.way === way);

/** Whether every choice is of its kind. Each page writes its days with them, and would break at a zone that isn't one. */
function isLook(look: Appearance): boolean {
  try {
    new Intl.DateTimeFormat(look.language, { timeZone: look.timeZone });
  } catch {
    return false;
  }
  return Object.entries(firstAppearance).every(([name, first]) => {
    const value = look[name as keyof Appearance];
    return value === null ? first === null : typeof value === typeof (first ?? "");
  });
}

/** Nine o'clock on a day that comes, on the clock of the site. */
function nineOn(isIt: (weekday: string) => boolean): Date {
  const clock = new Intl.DateTimeFormat("en-GB", {
    timeZone: site.timeZone,
    weekday: "short",
    hour: "2-digit",
    hourCycle: "h23",
  });
  const start = Math.ceil(Date.now() / HOUR) * HOUR;
  const today = clock.formatToParts(Date.now()).find(({ type }) => type === "weekday")?.value;
  for (let at = start; ; at += HOUR) {
    const parts = clock.formatToParts(at);
    const of = (name: string) => parts.find(({ type }) => type === name)?.value ?? "";
    if (of("hour") === "09" && of("weekday") !== today && isIt(of("weekday"))) return new Date(at);
  }
}

const untils: Record<string, () => Date> = {
  hour: () => new Date(Date.now() + HOUR),
  tomorrow: () => nineOn(() => true),
  monday: () => nineOn((weekday) => weekday === "Mon"),
};

export const choiceService = served<ChoiceService>({
  appearance: async (data, _, caller) => (await present(data, caller)).person.appearance,

  saveAppearance: async (data, input, caller) => {
    const { person } = await present(data, caller);
    if (!input.isEverywhere) {
      person.appearance = null;
      return undefined;
    }
    const known = Object.keys(firstAppearance);
    const change = Object.entries(input.change ?? {}).filter(([name]) => known.includes(name));
    const next = {
      ...(person.appearance ?? firstAppearance),
      ...(Object.fromEntries(change) as Partial<Appearance>),
    };
    if (!isLook(next)) throw new Refused({ message: "That can’t be chosen." });
    person.appearance = next;
    return undefined;
  },

  notifications: async (data, _, caller) => {
    const { notifications } = (await present(data, caller)).person;
    const { pausedUntil } = notifications;
    const isOver = pausedUntil !== null && Date.parse(pausedUntil) <= Date.now();
    return isOver ? { ...notifications, pausedUntil: null } : notifications;
  },

  saveTicks: async (data, input, caller) => {
    const { notifications } = (await present(data, caller)).person;
    const ticks = Array.isArray(input.ticks) ? input.ticks.slice(0, 200) : [];
    if (ticks.length === 0 || !ticks.every(({ row, way }) => isTick(row, way))) {
      throw new Refused({ message: "That can’t be turned on or off." });
    }
    const on = structuredClone(notifications.on) as Record<string, Record<string, boolean>>;
    for (const { row, way, isOn } of ticks) {
      on[row] = { ...on[row], [way]: isOn === true };
    }
    notifications.on = on;
    notifications.changedAt = new Date().toISOString();
    return undefined;
  },

  pause: async (data, input, caller) => {
    const { notifications } = (await present(data, caller)).person;
    const until = untils[wordsIn(input.id)]?.();
    if (!until || until.getTime() > Date.now() + 8 * DAY) {
      throw new Refused({ message: "Choose for how long." });
    }
    notifications.pausedUntil = until.toISOString();
    return { until: notifications.pausedUntil };
  },

  endPause: async (data, _, caller) => {
    (await present(data, caller)).person.notifications.pausedUntil = null;
    return undefined;
  },

  saveTimes: async (data, input, caller) => {
    const { notifications } = (await present(data, caller)).person;
    const { quiet, summaryAt, summaryDays } = input;
    const isTime = (value: unknown) =>
      typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
    if (input.isQuiet && !(quiet && isTime(quiet.start) && isTime(quiet.end))) {
      throw new Refused({ message: "Enter when it begins and when it ends." });
    }
    if (input.hasSummary && !(isTime(summaryAt) && summaryDays?.length > 0)) {
      throw new Refused({ message: "Enter a time, and choose one day at least." });
    }
    notifications.times = {
      isQuiet: input.isQuiet === true,
      quiet: quiet && isTime(quiet.start) && isTime(quiet.end) ? quiet : null,
      isQuietAtWeekends: input.isQuietAtWeekends === true,
      hasSummary: input.hasSummary === true,
      summaryAt: isTime(summaryAt) ? summaryAt : null,
      summaryDays: (summaryDays ?? []).filter(
        (day) => Number.isInteger(day) && day >= 0 && day < 7,
      ),
    };
    return undefined;
  },
});
