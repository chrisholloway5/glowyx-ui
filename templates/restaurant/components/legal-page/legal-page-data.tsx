import { ClauseRef, Link } from "glowyx-ui";
import type { ReactNode } from "react";
import { kitchen, money, tables } from "@/content/house";
import { pages, place, site } from "@/content/site";
import { priceOf } from "@/lib/prices";

/**
 * What holds for tables and orders. All of this is a sample for a house that doesn't exist: it shows how such a
 * text can be built, and not what yours has to say. That depends on what you do and where, and a lawyer knows it.
 * The privacy notice is a sample too, in content/privacy.tsx.
 */
export const text = {
  title: pages.terms.title,
  description: "What you can count on, and what we count on, in as few words as it takes.",
};

const { lines, city, postcode } = place.address;
/** Who stands behind the site, for the terms and the privacy notice. */
export const house = [...lines, city, postcode].join(", ");

/** Until so many hours before, a table can be given back for nothing. */
const HOURS_BEFORE = 3;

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
export const locale = money.locale;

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
    text: "This is a sample text for a house that doesn't exist. It is no legal advice, and nobody has checked whether it is enough anywhere. Put your own in its place, and have a lawyer read it.",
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
  { label: "For", value: "Tables, and what goes home" },
];

export interface LegalPoint {
  text: ReactNode;
  /** The `id` of the part that has all of it. */
  part: string;
}
export const summary: readonly LegalPoint[] = [
  {
    text: `You can give a table back until ${HOURS_BEFORE} hours before, and it costs nothing.`,
    part: "table",
  },
  { text: "An order that the kitchen has begun can't be taken back.", part: "home" },
  { text: "You pay when you have it in your hands.", part: "paying" },
  { text: "Tell us of an allergy each time.", part: "allergies" },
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
      `${site.name} is a restaurant at ${house}.`,
      <>
        You reach us at <Link href={`mailto:${site.email}`}>{site.email}</Link>, and by phone while
        we are open.
      </>,
    ],
  },
  {
    id: "table",
    title: "Your table",
    note: "Late is fine. Not coming without a word isn't.",
    clauses: [
      `A table is yours for ${tables.stay / 60} hours from the time that you have booked.`,
      {
        id: "give-back",
        text: `You can move it or give it back with the link of your booking. Until ${HOURS_BEFORE} hours before, that costs nothing.`,
      },
      "We hold it for twenty minutes. After that we may give it to somebody else, unless you have called.",
      `For more than ${tables.most} guests we make an agreement with you by phone or by letter.`,
    ],
  },
  {
    id: "evenings",
    title: "Evenings with one price",
    clauses: [
      "A chair at such an evening is paid ahead. You can give it back until seven days before, and get back what you have paid.",
      "After that you can send somebody else in your place, and need not tell us who.",
    ],
  },
  {
    id: "home",
    title: "What goes home",
    note: "Once the pan is on the fire, it is yours.",
    clauses: [
      `The agreement is made when we show you the time at which it is ready. That is ${kitchen.cooking} minutes later at the earliest.`,
      "You can call us and take it back until the kitchen has begun. Food goes off, so there is no right to send it back later.",
      `We drive to ${kitchen.delivery.postcodes.join(" and ")}, from ${priceOf(kitchen.delivery.least)} on. It costs ${priceOf(kitchen.delivery.price)}, and nothing from ${priceOf(kitchen.delivery.freeFrom)} on.`,
      "If it comes more than half an hour late, you needn't take it.",
    ],
  },
  {
    id: "paying",
    title: "Prices and paying",
    clauses: [
      "All prices have the tax in them. We add no service.",
      "At the table and for what goes home you pay at the end, by card or in cash.",
      "A tip for the kitchen is up to you, and goes to those who cooked.",
    ],
  },
  {
    id: "allergies",
    title: "Allergies",
    note: "We name what we put in. We can't promise that a trace of something else isn't in it.",
    clauses: [
      <>
        <Link href={pages.menu.href}>The card</Link> names for every dish which of the fourteen
        allergens it holds. Everything is cooked in one kitchen, so traces of others can be in it.
      </>,
      "Tell us of an allergy when you book or order, and again at the table. Then we say what we can cook for you and what not.",
    ],
  },
  {
    id: "wrong",
    title: "When something goes wrong",
    clauses: [
      "If a dish isn't what you have ordered or isn't good, tell us at once. You get another one, or your money.",
      "We are liable without a limit for harm to life and health, and for damage that we cause on purpose.",
      <>
        If we have to close on a day that you have booked, we tell you as soon as we know.{" "}
        <ClauseRef to="give-back">Clause</ClauseRef> then holds until the last minute.
      </>,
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
  { date: "2026-10-01", title: "Version 1", text: "The first of its kind here." },
];
