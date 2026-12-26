export interface FooterLink {
  label: string;
  href: string;
}

/** Your page with the state of the service. */
export const statusHref = "/status";

/** What is running, and where: what support asks for. An empty text shows none. */
export const version = "4.12.0";
export const region = "eu-west";

/** Two to four. */
export const links: readonly FooterLink[] = [
  { label: "Help", href: "/help" },
  { label: "Shortcuts", href: "/help/shortcuts" },
  { label: "Language", href: "/settings/language" },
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
