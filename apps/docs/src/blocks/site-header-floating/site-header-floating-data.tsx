import { SampleMark } from "glowyx-ui";
import type { ReactNode } from "react";

export interface HeaderLink {
  label: string;
  href: string;
}

export const text = {
  /** Beside the mark. It draws in as people scroll, and stays the link's name. */
  name: "Tolverby",
};

export const labels = {
  /** The name of the links in the bar, for a screen reader. */
  main: "Main",
  /** What a screen reader hears after the name in the logo. */
  home: "Home",
  /** The button that opens the links on a phone, and the name of the list. */
  menu: "Menu",
};

/** An `svg` or an `img` with an empty `alt`, about 28 px high. With `null` the name stands alone, and stays. */
export const mark: ReactNode = <SampleMark mark={5} tone="color" />;

/** Two to five short words: all of them stand in the bar. */
export const links: readonly HeaderLink[] = [
  { label: "Payments", href: "#payments" },
  { label: "Payouts", href: "#payouts" },
  { label: "Docs", href: "#docs" },
  { label: "Pricing", href: "#pricing" },
];

/** The one button, or `null`. */
export const action: HeaderLink | null = { label: "Start", href: "#start" };
