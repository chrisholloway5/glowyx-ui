/** Which sections the page of a piece has, for the search that leads to them. A test holds it against the pages. */
import type { PageItem } from "./item.ts";

export interface SectionLink {
  id: string;
  title: string;
}

/** The sections that search leads to by a word of their own, by the letter that stands for each in search/parts.json. */
export const sections = {
  i: { id: "installation", title: "Installation" },
  e: { id: "examples", title: "Examples" },
  v: { id: "variants", title: "Variants" },
  p: { id: "props", title: "Props" },
  r: { id: "reference", title: "Reference" },
  a: { id: "accessibility", title: "Keyboard and accessibility" },
  m: { id: "motion", title: "Motion and performance" },
} as const satisfies Readonly<Record<string, SectionLink>>;

export type SectionLetter = keyof typeof sections;

/** The sections that a piece's page has, as letters. */
export function sectionsOf(item: PageItem): string {
  const has: Readonly<Record<SectionLetter, boolean>> = {
    i: true,
    e: "examples" in item && item.examples.length > 1,
    v: "variants" in item && item.variants !== null,
    p: "props" in item,
    r: item.kind === "hook",
    a: "accessibility" in item && Boolean(item.accessibility),
    m: "motion" in item && Boolean(item.motion),
  };
  return Object.entries(has)
    .filter(([, there]) => there)
    .map(([letter]) => letter)
    .join("");
}
