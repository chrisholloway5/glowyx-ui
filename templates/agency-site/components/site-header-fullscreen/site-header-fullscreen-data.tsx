import type { ReactNode } from "react";
import { Brand } from "@/components/brand";
import { address, email, phone } from "@/content/office";
import { words } from "@/content/words";

export interface StageLink {
  label: string;
  href: string;
  /** A few words at the end of its line: how many, what it costs, who. */
  note?: string;
  /**
   * An `img` with an empty `alt`, or the image of your framework. It shows on a wide page while its link has
   * the pointer or the focus, and is loaded when the menu opens.
   */
  picture?: ReactNode;
}

export const labels = {
  /** The word that opens the menu, and its name while it is open. */
  menu: words.menu,
  close: words.close,
  /** The names of the two lists of links, for a screen reader. */
  main: words.main,
  elsewhere: words.elsewhere,
  /** What a screen reader hears after the name in the logo. */
  home: words.home,
};

/** An `img` with the company's name as its `alt` does as well. */
export const brand: ReactNode = <Brand />;

/** Up to six. The header of the site hands them over: components/site-header.tsx. */
export const links: readonly StageLink[] = [];

/** What people look for at the foot of the menu. Each may be left out. */
export const foot: {
  address?: readonly string[];
  links?: readonly { label: string; href: string; external?: boolean }[];
} | null = {
  address: [address.street, `${address.postcode} ${address.city}`.trim()],
  links: [
    { label: phone, href: `tel:${phone.replace(/[^+\d]/g, "")}` },
    { label: email, href: `mailto:${email}` },
  ],
};
