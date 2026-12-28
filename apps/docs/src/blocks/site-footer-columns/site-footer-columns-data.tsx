import { SampleLogo } from "glowyx-ui";
import { CameraIcon, MailIcon, RssIcon } from "lucide-react";
import type { ReactNode } from "react";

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

export const groups: readonly FooterGroup[] = [
  {
    heading: "Product",
    links: [
      { label: "Board", href: "#board" },
      { label: "Calendar", href: "#calendar" },
      { label: "Checklists", href: "#checklists" },
      { label: "Places", href: "#places" },
      { label: "Prices", href: "#prices" },
    ],
  },
  {
    heading: "Who it's for",
    links: [
      { label: "Clubs", href: "#clubs" },
      { label: "Libraries", href: "#libraries" },
      { label: "Museums", href: "#museums" },
      { label: "Neighbourhoods", href: "#neighbourhoods" },
    ],
  },
  {
    heading: "Help",
    links: [
      { label: "Guides", href: "#guides" },
      { label: "Bring your data", href: "#import" },
      { label: "Is it running?", href: "https://status.example", external: true },
      { label: "Write to us", href: "#contact" },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "About us", href: "#about" },
      { label: "Jobs", href: "#jobs", badge: "2 open" },
      { label: "Journal", href: "#journal" },
    ],
  },
];

export const places: readonly FooterPlace[] = [
  { label: "Photos from the evenings", href: "#photos", icon: <CameraIcon /> },
  { label: "The journal as a feed", href: "#feed", icon: <RssIcon /> },
  { label: "Write us an email", href: "mailto:hello@loomferry.example", icon: <MailIcon /> },
];

export const legal: readonly FooterLink[] = [
  { label: "Terms", href: "#terms" },
  { label: "Privacy", href: "#privacy" },
  { label: "Imprint", href: "#imprint" },
];
