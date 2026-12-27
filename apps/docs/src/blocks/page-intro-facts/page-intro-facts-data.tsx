import { type BreadcrumbsEntry, SamplePicture } from "glowyx-ui";
import type { ReactNode } from "react";

/** The harbour, its signs and the people are made up. */
export const text = {
  title: "Signs for a harbour that people get lost in",
  description:
    "Forty-one signs in four languages, on posts that stand in salt water twice a day. Since then the ferry has waited for nobody.",
};

/** Right under the text, or `null`. */
export const action: { label: string; href: string } | null = {
  label: "See all 24 pictures",
  href: "#pictures",
};

export const labels = {
  /** The name of the path, for a screen reader. */
  trail: "Breadcrumbs",
  /** On the button that opens what a long path leaves out. */
  more: "More pages",
  /** On a phone, in place of the path. */
  back: (page: string) => `Back to ${page}`,
};

/** From the first page to this one. The last entry is the page itself and needs no address. */
export const trail: readonly BreadcrumbsEntry[] = [
  { label: "Home", href: "#home" },
  { label: "Work", href: "#work" },
  { label: "Harbour signs" },
];

export interface IntroFact {
  term: string;
  /** Several stand below each other. A fact with nothing here is left out. */
  value: ReactNode | readonly ReactNode[];
  /** Makes a link of the value. */
  href?: string;
}
/** Two to eight, in the order in which people ask. */
export const facts: readonly IntroFact[] = [
  { term: "Client", value: "The harbour office" },
  { term: "Year", value: "2025 to 2026" },
  { term: "People", value: ["Ida, letters", "Tomas, metalwork", "Noor, drawings"] },
  { term: "On site", value: "Nine weeks, four of them in the rain" },
  { term: "Made of", value: "Enamel on steel, posts of larch" },
  { term: "Visit", value: "harbour-signs.example", href: "https://harbour-signs.example" },
];

/** An `img` with its `alt`, or the image of your framework, or `null`. It fills its box, which is 21 by 9. */
export const picture: ReactNode = (
  <SamplePicture scene="harbour" label="Sailing boats before three houses on the quay" />
);
