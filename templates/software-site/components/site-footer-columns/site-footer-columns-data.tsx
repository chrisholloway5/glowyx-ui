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
  description: `${site.name} helps small houses put on good evenings.`,
  rights: `© 2026 ${site.name}`,
};

export const labels = {
  /** The name of the part with all links, for a screen reader. */
  links: "Footer",
  /** What a screen reader hears after a link to another site. */
  newTab: "opens in a new tab",
};

export { brand } from "@/content/brand";

export const groups: readonly FooterGroup[] = [
  {
    heading: "What it does",
    links: Object.values(features).map(({ id, name }) => ({
      label: name,
      href: featurePages[id].href,
    })),
  },
  {
    heading: "Get it",
    links: [
      { label: "Prices", href: pages.pricing.href },
      { label: "Start a plan", href: onPages.start },
      { label: pages.news.title, href: pages.news.href },
      { label: "Contact", href: pages.contact.href },
    ],
  },
];

export const places: readonly FooterPlace[] = [
  { label: "Write us a mail", href: `mailto:${site.email}`, icon: <MailIcon /> },
];

export const legal: readonly FooterLink[] = [
  { label: "Terms", href: pages.terms.href },
  { label: "Privacy", href: pages.privacy.href },
];
