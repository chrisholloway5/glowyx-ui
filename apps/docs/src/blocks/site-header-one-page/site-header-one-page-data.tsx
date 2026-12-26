import { SampleLogo } from "glowyx-ui";
import type { ReactNode } from "react";

export interface PagePart {
  /** The `id` of the section, or of its heading. */
  id: string;
  /** One word, or two short ones. */
  label: string;
}

export const labels = {
  /** What a screen reader hears after the name in the logo. */
  home: "To the top",
  /** The name of the links in the bar, for a screen reader. */
  parts: "Parts of this page",
  /** The name of the bar at the foot of a phone, for a screen reader. */
  place: "Where you are",
  /** Stands in the bar at the foot until the first part is reached. */
  start: "On this page",
  position: (at: number, count: number) => `${at} of ${count}`,
};

/** An `img` with the name as its `alt` does as well. */
export const brand: ReactNode = <SampleLogo name="The Varrowby Gathering" mark={11} size="sm" />;

/** How wide it is, in rem: 12 are 192 px. From it follows at which width the links fit beside it. */
export const logoWidth = 12;

/** Three to six, in the order in which they stand on the page. */
export const parts: readonly PagePart[] = [
  { id: "programme", label: "Programme" },
  { id: "people", label: "People" },
  { id: "place", label: "Place" },
  { id: "tickets", label: "Tickets" },
  { id: "questions", label: "Questions" },
];

/** What the whole page is about, or `null`. */
export const action: { label: string; href: string } | null = {
  label: "Get a ticket",
  href: "#tickets",
};
