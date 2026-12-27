import { pages, site } from "@/content/site";

export interface FooterLink {
  label: string;
  href: string;
}

/** Your page with the state of the service, or `null` without one. */
export const statusHref = null;

/** What is running, and where: what support asks for. An empty text shows none. */
export const version = "";
export const region = "";

/** Two to four. */
export const links: readonly FooterLink[] = [
  { label: pages.terms.title, href: pages.terms.href },
  { label: pages.privacy.title, href: pages.privacy.href },
  { label: site.email, href: `mailto:${site.email}` },
];

export const labels = {
  /** The name of the links, for a screen reader. */
  links: "Help",
  /** The link on the left. `asking` stands there until the first answer has come. */
  states: {
    asking: "State of the service",
    working: "All systems working",
    slow: "Slower than usual",
    broken: "Something is broken",
    planned: "Planned work under way",
    unknown: "State unknown",
  },
  /** The name of the button with the version, on a smaller screen. */
  about: (version: string, region: string) => (version ? `Version ${version}` : `Region ${region}`),
  aboutTitle: "What you are using",
  version: "Version",
  region: "Region",
  browser: "Browser",
  /** The button that copies all three. */
  copy: "Copy for support",
  copied: "Copied",
  notCopied: "Not copied",
  /** The name of the switch, and its three choices. */
  theme: "Theme",
  light: "Light",
  dark: "Dark",
  system: "As the system",
};
