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

/** An `img` with the company's name as its `alt` does as well. */
export const brand: ReactNode = <SampleLogo name="Tolmere" mark={8} />;

/** Three to six pages. Those that people come for stand first. */
export const links: readonly HeaderLink[] = [
  { label: "Product", href: "#product" },
  { label: "Pricing", href: "#pricing" },
  { label: "Templates", href: "#templates" },
  { label: "Help", href: "#help" },
  { label: "About", href: "#about" },
];

/** The quiet way in, or `null`. */
export const signIn: HeaderLink | null = { label: "Sign in", href: "#sign-in" };

/** The one button, or `null`. Two words, so that it fits on a phone. */
export const start: HeaderLink | null = { label: "Try it", href: "#try" };
