import type { ReactNode } from "react";
import type { FigurePoint, RingRule } from "./panel-alert-rule-math";

export interface AlertRule extends RingRule {
  people: string[];
  way: string;
  /** Switched off, it tells nobody. */
  on: boolean;
}

export interface Figure {
  label: string;
  unit?: string | undefined;
  points: readonly FigurePoint[];
}

export interface Choice {
  id: string;
  label: string;
}

export interface RuleActions {
  save: (rule: AlertRule) => Promise<{ ok: boolean; message?: string | undefined } | undefined>;
  remove: () => Promise<{ ok: boolean; message?: string | undefined } | undefined>;
}

export const locale = "en-US";
export const timeZone = "Europe/Stockholm";
export const now = "2026-05-04T12:00:00+02:00";

export const text: { title: ReactNode } = { title: "Tell me when" };

const HOUR = 3_600_000;
const START = Date.UTC(2026, 3, 6);

/** Four weeks of orders an hour, made up: busy by day, quiet at night, and three bad spells. */
export const figure: Figure = {
  label: "Orders",
  unit: "an hour",
  points: Array.from({ length: 28 * 24 }, (_, at) => {
    const hour = at % 24;
    const usual = hour > 6 && hour < 22 ? 70 + 20 * Math.sin((hour - 6) / 3) : 45;
    const isBad = [130, 331, 502].some((from) => at >= from && at < from + 3);
    return { at: START + at * HOUR, value: Math.round(isBad ? 25 : usual + ((at * 7) % 11) - 5) };
  }),
};

export const people: readonly Choice[] = [
  { id: "ana", label: "Ana Ruiz" },
  { id: "shop", label: "The shop team" },
  { id: "bo", label: "Bo Ek" },
];
export const ways: readonly Choice[] = [
  { id: "email", label: "e-mail" },
  { id: "chat", label: "chat" },
  { id: "text", label: "text message" },
];

export const defaultValue: AlertRule = {
  direction: "below",
  limit: 40,
  minutes: 60,
  people: ["ana", "shop"],
  way: "email",
  noNews: true,
  on: true,
};

export const labels = {
  when: "When",
  falls: "falls below",
  rises: "rises above",
  direction: "Direction",
  limit: "Limit",
  for: "for",
  minutes: "Minutes",
  // With the comma that your language has there, or without one.
  minutesUnit: "minutes,",
  back: "Quiet again from",
  tell: "tell",
  people: "Who hears about it",
  by: "by",
  way: "How",
  noNews: "No news from the source: tell me too",
  on: "On",
  off: "Switched off: it tells nobody.",
  decrease: "Decrease",
  increase: "Increase",
  amount: (written: string, unit: string) => `${written} ${unit}`,
  summary: (rule: {
    figure: string;
    falls: string;
    /** With its unit. */
    limit: string;
    /** "60 minutes" */
    time: string;
    people: string;
    way: string;
  }) =>
    `When ${rule.figure} ${rule.falls} ${rule.limit} for ${rule.time}, tell ${rule.people} by ${rule.way}.`,
  nobody: "nobody",
  chart: (figure: string) => `${figure} in the last weeks, with the limit`,
  usual: "Dashed: the usual",
  // `time` is what the figures go over: "4 weeks".
  rang: (times: number, written: string, time: string) =>
    `It would have rung ${times === 1 ? "once" : `${written} times`} in ${time}`,
  never: (time: string) => `It would never have rung in ${time}.`,
  often: (written: string) => `${written} times: too many?`,
  unknown: (time: string) => `Nobody knows the figure for ${time} of it.`,
  noData: "No figures yet, so nobody can say how often it would ring.",
  save: "Save",
  saved: "Saved",
  unsaved: "Not saved yet",
  saving: "Saving…",
  remove: "Remove rule",
  sure: "Remove it for good",
  keep: "Keep it",
  removed: "The rule is removed.",
  missingLimit: "Give a limit and a time before saving.",
  missingPeople: "Choose somebody to tell.",
  chooseWay: "Choose",
  missingWay: "Choose how to tell.",
  madeBy: (name: string, day: string) => `Made by ${name} on ${day}.`,
  left: (name: string, day: string) =>
    `Made by ${name} on ${day}, who is no longer in the list. Check who hears about it.`,
  failed: "That didn’t work. Try again.",
  noAnswer: "No answer yet: nobody knows whether it arrived. Try again.",
  sampleNote: "This is a sample: nothing was sent. Pass actions.",
};
