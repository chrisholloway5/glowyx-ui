import type { PlainDate } from "glowyx-ui";
import { now, paper } from "@/content/paper";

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
export const locale: string = paper.locale;

/** The name of the paper. */
export const name: string = paper.name;

/** Below the name, or `null`. */
export const motto: string = paper.motto;

/**
 * The day that stands above the name. A paper has one day for everybody, so it comes from the build or
 * the server and never from the reader's clock. `null` leaves it out.
 */
export const date: PlainDate = now.slice(0, 10) as PlainDate;

/** At the start and at the end of the name: two, or none. */
export const ears: readonly [HeaderEar, HeaderEar] | null = null;

/** Five to nine. On a phone they stand in a row that is pushed sideways. */
export const sections: readonly HeaderLink[] = [];

/** Each of the three may be `null`. */
export const search: HeaderLink | null = null;
export const signIn: HeaderLink | null = null;
export const subscribe: HeaderLink | null = null;
