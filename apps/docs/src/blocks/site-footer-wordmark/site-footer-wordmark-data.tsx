import { SampleLogo } from "glowyx-ui";
import type { ReactNode } from "react";

export interface FooterLine {
  text: string;
  /** Without one it is plain text, such as a line of the address. */
  href?: string;
  /** Another site: a screen reader hears that it opens in a new tab. */
  external?: boolean;
}

export interface FooterList {
  heading: string;
  lines: readonly FooterLine[];
}

/** Sillmoor, the studio on all pages of this kind, and its address are made up. */
export const text = {
  /** One or two sentences, set large. Something that only you would say. */
  title: "If a garden of ours is on your way home, sit down in it. That is what it is for.",
  rights: "© 2026 Sillmoor",
};

/**
 * The large letters at the very end. `short` stands in their place on a phone, for a name of more than about
 * ten letters: thirty across a phone are as small as the text above them.
 */
export const wordmark: { name: string; short?: string } | null = { name: "Sillmoor" };

export const labels = {
  /** The name of the part with all links, for a screen reader. */
  links: "Footer",
  /** What a screen reader hears after the name in the logo. */
  home: "Home",
  /** What a screen reader hears after a link to another site. */
  newTab: "opens in a new tab",
};

/** The logo with the name in it, which is the one that is read out. An `img` has the name as its `alt`. */
export const brand: ReactNode = <SampleLogo name="Sillmoor" mark={14} size="sm" />;

/** One to four, and best short: what isn't here is in the menu. */
export const lists: readonly FooterList[] = [
  {
    heading: "The studio",
    lines: [
      { text: "Work", href: "#work" },
      { text: "Services", href: "#services" },
      { text: "People", href: "#people" },
      { text: "Two free places", href: "#jobs" },
    ],
  },
  {
    heading: "By the old dock",
    lines: [
      { text: "Kattendijk 14" },
      { text: "9000 Ghent" },
      { text: "Monday to Friday, 8 to 17" },
      { text: "How to find the door", href: "#door" },
    ],
  },
  {
    heading: "Say something",
    lines: [
      { text: "hello@sillmoor.example", href: "mailto:hello@sillmoor.example" },
      { text: "Half an hour with Maud", href: "#talk" },
      { text: "Pictures from the sites", href: "https://pictures.example", external: true },
    ],
  },
];

export const legal: readonly { label: string; href: string }[] = [
  { label: "Imprint", href: "#imprint" },
  { label: "Privacy", href: "#privacy" },
];
