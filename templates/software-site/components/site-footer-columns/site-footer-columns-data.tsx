import { SampleLogo } from "glowyx-ui";
import { MailIcon } from "lucide-react";
import type { ReactNode } from "react";
import { features } from "@/content/features";
import { featurePages, places as onPages, pages, site } from "@/content/site";

export interface FooterLink {
  label: string;
  href: string;
  /** A word after it, such as "Hiring". */
  badge?: string;
  /** Another site: it gets a small arrow, and a screen reader hears that it opens in a new tab. */
  external?: boolean;
}

export interface FooterGroup {
  heading: string;
  links: readonly FooterLink[];
}

export interface FooterPlace {
  /** What it is and where: "Our photos on Pixelfed". */
  label: string;
  href: string;
  icon: ReactNode;
}

export const text = {
  description: "Loomferry helps small houses put on good evenings.",
  rights: "© 2026 Loomferry",
};

export const labels = {
  /** The name of the part with all links, for a screen reader. */
  links: "Footer",
  /** What a screen reader hears after a link to another site. */
  newTab: "opens in a new tab",
};

/** An `img` with the company's name as its `alt` does as well. */
export const brand: ReactNode = <SampleLogo name="Loomferry" mark={12} />;

const { board, calendar, checklists, places: ofPlaces } = features;

export const groups: readonly FooterGroup[] = [
  {
    heading: "What it does",
    links: [board, calendar, checklists, ofPlaces].map(({ id, name }) => ({
      label: name,
      href: featurePages[id].href,
    })),
  },
  {
    heading: "Get it",
    links: [
      { label: "Prices", href: pages.pricing.href },
      { label: "Start a plan", href: onPages.start },
      { label: "Contact", href: pages.contact.href },
    ],
  },
];

export const places: readonly FooterPlace[] = [
  { label: "Write us a mail", href: `mailto:${site.email}`, icon: <MailIcon /> },
];

export const legal: readonly FooterLink[] = [];
