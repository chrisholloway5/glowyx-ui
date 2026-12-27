import type { ReactNode } from "react";
import { pages, site } from "@/content/pages";

export interface FooterLink {
  label: string;
  href: string;
}

export interface FooterPlace {
  /** What it is and where: "Our photos on Pixelfed". It isn't shown. */
  label: string;
  href: string;
  icon: ReactNode;
}

export const text = {
  rights: `${site.name}, ${site.address.city}`,
};

export const labels = {
  /** The name of the links, for a screen reader. */
  links: "Footer",
  /** What a screen reader hears after the name in the logo. */
  home: "Home",
};

/** The name stands above the till already, and leads back to the basket. */
export const brand: ReactNode = null;

/** What the law asks for beside a button that costs money. */
export const links: readonly FooterLink[] = [pages.delivery, pages.terms, pages.privacy].map(
  ({ title, href }) => ({ label: title, href }),
);

export const places: readonly FooterPlace[] = [];
