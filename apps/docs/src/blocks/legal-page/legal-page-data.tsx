import { ClauseRef } from "glowyx-ui";
import type { ReactNode } from "react";

/**
 * All of this is a sample for a company that doesn't exist. It shows how such a text can be built, and
 * not what yours has to say: that depends on what you do and where, and a lawyer knows it.
 */
export const text = {
  title: "Terms of use",
  description:
    "What you can count on, and what we count on. They hold from the day you open an account.",
};

export const labels = {
  print: "Print or save as PDF",
  contents: "Contents",
  /** What a screen reader says before a notice, whose colour it can't see. */
  notice: "Please note:",
  summary: "In short",
  /** The link from a sentence of the summary to its part. */
  part: (number: number) => `Part ${number}`,
  /** Below the summary, before the parts that it leaves out. */
  full: "Only the full text below counts. The summary says nothing about:",
  /** Below a summary that leaves nothing out. */
  whole: "Only the full text below counts.",
  /** Above the words in the margin. */
  note: "In plain words",
  changed: (date: string) => `Changed on ${date}`,
  /** In the place of a part that was taken out. It keeps its number, since people quote it. */
  removed: "Removed",
  versions: "What has changed",
};

/** The language of the dates. */
export const locale = "en-US";

export interface LegalLink {
  label: string;
  href: string;
}

export interface LegalNotice {
  tone?: "info" | "warning";
  text: ReactNode;
  link?: LegalLink;
}
/**
 * What somebody has to know before reading. Delete the sample's own, and use it on an old version, "These
 * terms held until September 30, 2026", or ahead of a new one, "New terms hold from January 1, 2027".
 */
export const notices: readonly LegalNotice[] = [
  {
    tone: "warning",
    text: "This is sample text for a made-up company. Have your own checked by a lawyer.",
  },
];

export interface LegalFact {
  label: string;
  value?: ReactNode;
  /** A day, such as "2026-10-01", which is written as `locale` has it. */
  date?: string;
}
export const facts: readonly LegalFact[] = [
  { label: "Valid from", date: "2026-10-01" },
  { label: "Version", value: "4" },
  { label: "For", value: "Everybody with an account" },
];

export interface LegalPoint {
  text: ReactNode;
  /** The `id` of the part that has all of it. */
  part: string;
}
export const summary: readonly LegalPoint[] = [
  { text: "What you write in Loomferry stays yours.", part: "your-texts" },
  {
    text: "You pay for a month or a year ahead, and can stop before the next one.",
    part: "paying",
  },
  {
    text: "You can take all your plans with you, for ninety days after you leave.",
    part: "ending",
  },
  { text: "When we are down for long, you get money back.", part: "service" },
  { text: "We tell you thirty days before anything here changes.", part: "changes" },
];

export interface LegalClause {
  text: ReactNode;
  /** Its address, for a `ClauseRef` and for a link that somebody sends. */
  id?: string;
  /** The points below it: (a), (b), (c). */
  points?: readonly ReactNode[];
}
export interface LegalPart {
  /** Its address. Keep it when the title or the number changes: people have links to it. */
  id: string;
  title: string;
  /** Each is a sentence or two, or an object where it has an address or points of its own. */
  clauses: readonly (ReactNode | LegalClause)[];
  /** What it means, for somebody who won't read all of it. */
  note?: ReactNode;
  /** The day of its last change, such as "2026-10-01". */
  changed?: string;
  /** It was taken out: its number stays, and those of all others. */
  removed?: boolean;
}
export const parts: readonly LegalPart[] = [
  {
    id: "us",
    title: "Who we are",
    clauses: [
      "Loomferry is a service for planning events. The company behind it is Loomferry, 48 Loftwater Street, New York.",
      "In these terms, a plan is an event with its jobs, places, times and people. A team is everybody who can open your plans.",
    ],
  },
  {
    id: "account",
    title: "Your account",
    note: "One person, one account. Tell us at once if somebody else gets in.",
    clauses: [
      "You have to be sixteen or older to open an account.",
      "An account is for one person. Give everybody in your team one of their own: it costs nothing.",
      {
        id: "stolen-account",
        text: "Keep your password to yourself. If you think that somebody else has it, write to us. Until your letter arrives, we have to take what happens in your account as yours.",
      },
    ],
  },
  {
    id: "your-texts",
    title: "What you write",
    note: "Your plans are yours. We may only do with them what is needed to show them to you and your team.",
    clauses: [
      "Everything that you and your team put into Loomferry stays yours.",
      {
        text: "You allow us to store, copy and show it, as far as that is needed",
        points: [
          "to run the service for you,",
          "to keep copies in case something breaks, and",
          "to help you when you ask.",
        ],
      },
      {
        id: "forbidden",
        text: "Don't use Loomferry",
        points: [
          "to break the law, or to help somebody break it,",
          "to send messages to people who don't want them, or",
          "to get into plans of others.",
        ],
      },
    ],
  },
  {
    id: "paying",
    title: "Prices and paying",
    changed: "2026-10-01",
    note: "You pay ahead. A bill that isn't paid closes nothing for thirty days.",
    clauses: [
      "What each plan costs is on our page of prices. Taxes are added to it where the law says so.",
      "You pay for a month or for a year ahead. It goes on for as long again, unless you stop it before the last day.",
      {
        id: "late-payment",
        text: "If a bill isn't paid, we remind you twice. After thirty days your plans can be read and no longer changed, until it is paid.",
      },
      "When a price goes up, the old one holds until the end of what you have paid for.",
    ],
  },
  { id: "trial", title: "Trial versions", clauses: [], removed: true },
  {
    id: "service",
    title: "What we promise",
    note: "It works nearly always. When it doesn't, you get money back.",
    clauses: [
      {
        id: "uptime",
        text: "Loomferry can be reached for 99.5% of each month. Work that we announce three days ahead isn't counted.",
      },
      <>
        For each hour below what <ClauseRef to="uptime">clause</ClauseRef> promises, we give you a
        day for free. Write to us within sixty days.
      </>,
      "We answer letters about faults within one working day.",
    ],
  },
  {
    id: "ending",
    title: "Leaving",
    note: "Leave whenever you like. Take your plans with you within ninety days.",
    clauses: [
      "You can close your account at any time, in its settings. What you have paid for goes on until its last day.",
      {
        text: "We may close an account",
        points: [
          <>
            at once, if somebody uses it for what <ClauseRef to="forbidden">clause</ClauseRef>{" "}
            forbids, and
          </>,
          <>
            sixty days after the second letter in <ClauseRef to="late-payment">clause</ClauseRef>.
          </>,
        ],
      },
      "For ninety days after the end you can download all plans of your account. Then we delete them.",
    ],
  },
  {
    id: "liability",
    title: "When something goes wrong",
    changed: "2026-10-01",
    note: "We pay for damage that is our fault, up to a limit. There is no limit where people are hurt.",
    clauses: [
      "We are liable without a limit for harm to life and health, and for damage that we cause on purpose.",
      "For all other damage we are liable up to what you paid us in the twelve months before it.",
      "We aren't liable for an event that has to be called off, unless we caused that on purpose.",
    ],
  },
  {
    id: "changes",
    title: "When these terms change",
    note: "You hear of it a month before, and can leave if you don't agree.",
    clauses: [
      "We write to you at least thirty days before a new version holds, and say what is different.",
      <>
        If you don't agree, close your account before that day. You then get back what you have paid
        for the time after it, also where <ClauseRef to="ending">part</ClauseRef> says otherwise.
      </>,
    ],
  },
  {
    id: "law",
    title: "Which law holds",
    clauses: [
      "The law of the country that you live in holds, if you are a private person. For companies it is the law of the place where we are.",
      "If one sentence here turns out not to hold, all others still do.",
    ],
  },
];

export interface LegalVersion {
  /** The day from which it held. */
  date: string;
  title: string;
  /** What was different, in a sentence. */
  text: ReactNode;
  /** Where the whole of it can be read. */
  link?: LegalLink;
}
/** The newest first. */
export const versions: readonly LegalVersion[] = [
  {
    date: "2026-10-01",
    title: "Version 4",
    text: "Thirty days to pay a late bill, and not fourteen. Trial versions are gone, as there is a free plan now.",
  },
  {
    date: "2026-02-15",
    title: "Version 3",
    text: "A day for free for each hour that Loomferry can't be reached.",
    link: { label: "Read version 3", href: "#version-3" },
  },
  {
    date: "2025-06-02",
    title: "Version 2",
    text: "Plans can be downloaded for ninety days after the end.",
    link: { label: "Read version 2", href: "#version-2" },
  },
];
