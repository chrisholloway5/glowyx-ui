import type { PlainDate } from "glowyx-ui";

export interface HeaderLink {
  label: string;
  href: string;
}

/** What stands on both sides of the name: the issue that is out, a deadline, a price, tonight's tide. */
export interface HeaderEar {
  title: string;
  /** One short line. */
  text: string;
  href: string;
}

export const labels = {
  /** The name of the navigation, for a screen reader. */
  sections: "Sections",
  /** The same for those in the slim bar: a page may show both, and two of one name can't be told apart. */
  bar: "Sections, in the bar",
  /** What a screen reader hears after the name of the paper. */
  home: "Front page",
  /** The word that holds the sections without room in the slim bar. */
  more: "More",
  /** The button that opens the sheet on a phone, and the one that closes it. */
  menu: "Menu",
  close: "Close",
};

/** The language of the date. */
export const locale = "en-GB";

/** The name of the paper. The magazine and its town are made up. */
export const name = "Varrowby";

/** Below the name, or `null`. */
export const motto = "Things made, mended and kept";

/**
 * The day that stands above the name. A paper has one day for everybody, so it comes from the build or
 * the server and never from the reader's clock. `null` leaves it out.
 */
export const date: PlainDate = "2026-06-09";

/** At the start and at the end of the name: two, or none. */
export const ears: readonly [HeaderEar, HeaderEar] | null = [
  { title: "Issue 56 is out", text: "May and June, 96 pages", href: "#issue-56" },
  { title: "Write to us", text: "Letters for issue 57 by 19 June", href: "#letters-57" },
];

/** Five to nine. On a phone they stand in a row that is pushed sideways. */
export const sections: readonly HeaderLink[] = [
  { label: "Boats", href: "#boats" },
  { label: "Workshop", href: "#workshop" },
  { label: "Kitchen", href: "#kitchen" },
  { label: "Garden", href: "#garden" },
  { label: "Harbour", href: "#harbour" },
  { label: "People", href: "#people" },
  { label: "Books", href: "#books" },
  { label: "Letters", href: "#letters" },
];

/** Each of the three may be `null`. */
export const search: HeaderLink | null = { label: "Search", href: "#search" };
export const signIn: HeaderLink | null = { label: "Sign in", href: "#sign-in" };
export const subscribe: HeaderLink | null = { label: "Subscribe", href: "#subscribe" };
