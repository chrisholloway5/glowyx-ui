import { SampleLogo } from "glowyx-ui";
import type { ReactNode } from "react";

export interface HeaderLink {
  label: string;
  href: string;
}

export const labels = {
  /** The name of the navigation, for a screen reader. */
  main: "Main",
  /** What a screen reader hears after the name in the logo. */
  home: "Home",
  /** The button that opens the sheet on a phone, and the one that closes it. */
  menu: "Menu",
  close: "Close",
};

/**
 * It has the colour of the words, so that it can be seen on the picture and on the page. An `img` in one colour does
 * as well if it is written as `[&_img]:dark:invert` or comes in two files.
 */
export const brand: ReactNode = <SampleLogo name="Fennimoor" mark={13} />;

/** Three to six pages. Those that people come for stand first. */
export const links: readonly HeaderLink[] = [
  { label: "Reserves", href: "#reserves" },
  { label: "Help", href: "#help" },
  { label: "Events", href: "#events" },
  { label: "Shop", href: "#shop" },
];

/** The one button, or `null`. One or two words, so that it fits on a phone. */
export const action: HeaderLink | null = { label: "Give", href: "#give" };
