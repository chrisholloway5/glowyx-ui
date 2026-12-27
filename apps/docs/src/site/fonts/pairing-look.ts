import type { FontItem } from "../../content/item.ts";
import { stackOf } from "./family.ts";
import { ownSpecimen, passages } from "./specimens.ts";
import { headingWeight } from "./weights.ts";

/** What the small page of a pairing says, and the value of `font-family` for each part of it. */
export interface PairingLook {
  page: { title: string; text: string };
  /** A line of code. */
  code: string;
  heading: string;
  headingWeight: number;
  body: string;
  mono: string;
  /** For a pairing with a font for another script: a text in that. */
  script?: { stack: string; lang: string; rtl?: true | undefined; text: string } | undefined;
}

/** What the small pages say, one after the other, so that two beside each other differ. */
export const pages = [passages.serif, passages.sans, passages.display, passages.slab];
export const codes = [
  "npm run dev",
  "GET /departures?from=quay-7",
  "git switch -c spring-hours",
  "total: 1,284",
];

const pageAt = (at: number) => pages[at % pages.length] as (typeof pages)[number];
/** The headline of a pairing, by its place in the list. */
export const headlineAt = (at: number): string => pageAt(at).title;

/** A pairing as a small page shows it. Its place in the list picks the text. */
export function lookOf(
  { id, pairing }: FontItem,
  byId: ReadonlyMap<string, FontItem>,
  at: number,
): PairingLook {
  const fontOf = (part = "") => {
    const found = byId.get(part);
    if (!found) throw new Error(`${id}: there is no font "${part}"`);
    return found;
  };
  const stack = (part?: string) => stackOf(fontOf(part).font);
  const other = pairing?.arabic ?? pairing?.script;
  const own = other ? ownSpecimen(fontOf(other)) : undefined;
  return {
    page: pageAt(at),
    code: codes[at % codes.length] as string,
    heading: stack(pairing?.heading),
    headingWeight: headingWeight(fontOf(pairing?.heading)),
    body: stack(pairing?.body),
    mono: stack(pairing?.mono),
    ...(own && { script: { stack: stack(other), lang: own.lang, rtl: own.rtl, text: own.text } }),
  };
}
