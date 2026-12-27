import type { ReactNode } from "react";
import { Brand } from "@/components/brand";
import { address, email, hours, name, phone, shortName } from "@/content/office";
import { menu, pages } from "@/content/site";
import { words } from "@/content/words";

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

export const text = {
  /** One or two sentences, set large. Something that only you would say. */
  title: "If a stair of ours creaks, call us. We would like to hear it.",
  rights: `© ${name}`,
};

/**
 * The large letters at the very end. `short` stands in their place on a phone, for a name of more than about
 * ten letters: thirty across a phone are as small as the text above them.
 */
export const wordmark: { name: string; short?: string } | null = { name, short: shortName };

export const labels = {
  /** The name of the part with all links, for a screen reader. */
  links: words.footer,
  /** What a screen reader hears after the name in the logo. */
  home: words.home,
  /** What a screen reader hears after a link to another site. */
  newTab: "opens in a new tab",
};

/** The logo with the name in it, which is the one that is read out. An `img` has the name as its `alt`. */
export const brand: ReactNode = <Brand />;

/** One to four, and best short: what isn't here is in the menu. */
export const lists: readonly FooterList[] = [
  {
    heading: "The office",
    lines: menu().map(({ title, href }) => ({ text: title, href })),
  },
  {
    heading: "Where we are",
    lines: [
      { text: address.street },
      { text: `${address.postcode} ${address.city}`.trim() },
      { text: hours },
      { text: "The way without a step", href: `${pages.contact.href}#without-a-step` },
    ],
  },
  {
    heading: "Say something",
    lines: [
      { text: phone, href: `tel:${phone.replace(/[^+\d]/g, "")}` },
      { text: email, href: `mailto:${email}` },
      { text: "Half an hour, free", href: pages.contact.href },
    ],
  },
];

export const legal: readonly { label: string; href: string }[] = [
  { label: pages.imprint.title, href: pages.imprint.href },
  { label: pages.privacy.title, href: pages.privacy.href },
];
