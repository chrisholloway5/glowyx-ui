import { ClauseRef, Link } from "glowyx-ui";
import type { ReactNode } from "react";
import { place } from "@/components/contact-split/contact-split-data";
import { eventsAYear, freeEvents, prices } from "@/content/prices";
import { pages, site } from "@/content/site";

/**
 * The terms. All of this is a sample for a company that doesn't exist: it shows how such a text can be built,
 * and not what yours has to say. That depends on what you do and where, and a lawyer knows it. The privacy
 * notice is a sample too, in content/privacy.tsx.
 */
export const text = {
  title: pages.terms.title,
  description:
    "What you can count on, and what we count on. They hold from the day you start your first plan.",
};

/** Who stands behind the site, for the terms and the privacy notice: the name and the address of the contact page. */
const { lines = [], city, region, postcode } = place.address ?? {};
export const company = [...lines, city, [region, postcode].filter(Boolean).join(" ")]
  .filter(Boolean)
  .join(", ");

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
 * What somebody has to know before reading. This one stands above the terms and above the privacy notice. Delete
 * it when both texts are yours: `[]` in its place. Later it is of use on an old version, "These terms held until
 * September 30, 2026", or ahead of a new one, "New terms hold from January 1, 2027".
 */
export const notices: readonly LegalNotice[] = [
  {
    tone: "warning",
    text: "This is a sample text for a company that doesn't exist. It is no legal advice, and nobody has checked whether it is enough anywhere. Put your own in its place, and have a lawyer read it.",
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
  { label: "Version", value: "2" },
  { label: "For", value: "Everybody with a plan" },
];

export interface LegalPoint {
  text: ReactNode;
  /** The `id` of the part that has all of it. */
  part: string;
}
export const summary: readonly LegalPoint[] = [
  { text: "What you write in your plans stays yours.", part: "content" },
  { text: "You pay ahead, and can leave at the end of any month.", part: "paying" },
  {
    text: `You take all of it along. We delete our copy ${site.keptFor} after you leave.`,
    part: "leaving",
  },
  { text: "When we are down for long, you get money back.", part: "service" },
  { text: "You hear of every change here a month before.", part: "changes" },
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
      `${site.name} is a service for planning events. The company behind it is ${company}.`,
      "In these terms, a plan is an event with its jobs, places, hours and people. Helpers are those whom you send a link to a plan.",
    ],
  },
  {
    id: "account",
    title: "Your account",
    note: "One person, one account. Helpers need none.",
    clauses: [
      "You have to be eighteen or older to open an account.",
      "An account is for one person who plans. Helpers see their jobs by the link that you send them, and need no account.",
      {
        id: "stolen-account",
        text: "Keep the links to your account to yourself. If you think that somebody else has one, write to us, and we close them.",
      },
    ],
  },
  {
    id: "content",
    title: "What you write",
    note: "Your plans are yours. We do with them only what is needed to show them to you and your helpers.",
    clauses: [
      "Everything that you and your helpers write into a plan stays yours.",
      {
        text: "You allow us to store, copy and show it, as far as that is needed",
        points: [
          "to run the service for you,",
          "to have a copy in case something breaks, and",
          "to help you when you ask.",
        ],
      },
      {
        id: "forbidden",
        text: `Don't use ${site.name}`,
        points: [
          "to break the law,",
          "to write to people who don't want it, or",
          "to get into the plans of others.",
        ],
      },
    ],
  },
  {
    id: "paying",
    title: "Prices and paying",
    changed: "2026-10-01",
    note: "You pay ahead. A late bill locks nothing for thirty days.",
    clauses: [
      <>
        What each plan costs, and what is in it, is on{" "}
        <Link href={pages.pricing.href}>our page of prices</Link>. Sales tax is added where the law
        asks for it.
      </>,
      `${prices.room.name} costs nothing and holds ${eventsAYear(freeEvents)}. For the others you pay a month or a year ahead, and that goes on until you change your plan or leave.`,
      {
        id: "late-payment",
        text: "If a bill isn't paid, we remind you twice. After thirty days your plans can be read and no longer changed, until it is paid.",
      },
      "When a price goes up, the old one holds until the end of what you have paid for.",
    ],
  },
  {
    id: "service",
    title: "What we promise",
    note: "It works nearly always. When it doesn't, you get money back.",
    clauses: [
      {
        id: "uptime",
        text: `${site.name} can be reached for 99.5% of each month. Work that we announce three days ahead doesn't count.`,
      },
      <>
        For each hour below what <ClauseRef to="uptime">clause</ClauseRef> promises you get a day
        for free. Write to us within sixty days.
      </>,
      "How soon we answer, and whether there is somebody to call, depends on your plan. The page of prices says it.",
    ],
  },
  {
    id: "leaving",
    title: "Leaving",
    note: "Leave at the end of any month, and take everything along.",
    clauses: [
      "You can leave at the end of any month, with a button in the settings. If you have paid for a year, you get back what you have paid for the months after it.",
      "You get a file with all your plans, people and costs, which opens in any spreadsheet.",
      `We delete our copy ${site.keptFor} after you leave, or on the same day if you ask for that.`,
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
    ],
  },
  {
    id: "liability",
    title: "When something goes wrong",
    note: "We pay for damage that is our fault, up to a limit. There is no limit where people are hurt.",
    clauses: [
      "We are liable without a limit for harm to life and health, and for damage that we cause on purpose.",
      "For all other damage we are liable up to what you have paid us in the twelve months before it.",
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
        If you don't agree, leave before that day, as <ClauseRef to="leaving">part</ClauseRef> says.
      </>,
    ],
  },
  {
    id: "law",
    title: "Which law holds",
    clauses: [
      "For companies it is the law of the place where we are. If you are a private person, it is the law of the country that you live in.",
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
    title: "Version 2",
    text: "Thirty days to pay a late bill, and not fourteen.",
  },
  { date: "2025-11-26", title: "Version 1", text: "The first terms." },
];
