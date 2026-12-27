import type { ReactNode } from "react";

/**
 * What the page takes when nothing else is given to it. This site has one such text, the privacy notice in
 * content/privacy.tsx, so all but the small words is empty here.
 */
export const text = {
  title: "",
  description: "",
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
export { locale } from "@/content/words";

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
export const notices: readonly LegalNotice[] = [];

export interface LegalFact {
  label: string;
  value?: ReactNode;
  /** A day, such as "2026-10-01", which is written as `locale` has it. */
  date?: string;
}
export const facts: readonly LegalFact[] = [];

export interface LegalPoint {
  text: ReactNode;
  /** The `id` of the part that has all of it. */
  part: string;
}
export const summary: readonly LegalPoint[] = [];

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
export const parts: readonly LegalPart[] = [];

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
export const versions: readonly LegalVersion[] = [];
