import { SampleLogo } from "glowyx-ui";
import type { ReactNode } from "react";

export interface FooterLink {
  label: string;
  href: string;
}

export interface FooterGroup {
  heading: string;
  links: readonly FooterLink[];
}

export const text = {
  /** What comes and how often, in one breath. */
  title: "One letter, on the first Sunday",
  description:
    "What opened in Varrowby, what closed, and one long story to read with your breakfast.",
  /** Under the field: what you do with the address. */
  note: "For this letter alone. Each one has a link that ends it.",
  rights: "© 2026 Varrowby Post",
};

export const labels = {
  email: "Your email address",
  /** Shows in the empty field what an address looks like. */
  example: "name@example.com",
  subscribe: "Send it to me",
  /** The name of the links, for a screen reader. */
  links: "Footer",
  /** What a screen reader hears after the name in the logo. */
  home: "Home",
  empty: "Enter your email address.",
  invalid: "Check the address. It should look like name@example.com.",
  failed: "That didn't work, and your address is still here. Try once more.",
  /** When a link in a mail has to be pressed first. */
  confirm: (email: ReactNode): ReactNode => (
    <>Look into your email: the link that we sent to {email} makes it certain.</>
  ),
  /** When nothing more has to be done, or the address was on the list already. */
  done: (email: ReactNode): ReactNode => <>The next letter goes to {email}.</>,
  wrong: "Not your address?",
  edit: "Change it",
  privacy: "Privacy",
};

/** An `img` with the name as its `alt` does as well. */
export const brand: ReactNode = <SampleLogo name="Varrowby Post" mark={9} size="sm" />;

/** Lets people see what they agree to. `null` for none. */
export const last: FooterLink | null = {
  label: "Read the last one",
  href: "#letters",
};

/** The page about what happens to addresses, or `null`. */
export const privacyHref: string | null = "#privacy";

/** Two to four. */
export const groups: readonly FooterGroup[] = [
  {
    heading: "Read",
    links: [
      { label: "This week", href: "#week" },
      { label: "Long stories", href: "#stories" },
      { label: "Council, in plain words", href: "#council" },
      { label: "What's on", href: "#whats-on" },
    ],
  },
  {
    heading: "Take part",
    links: [
      { label: "Tell us something", href: "#tell" },
      { label: "Place a notice", href: "#notice" },
      { label: "Become a member", href: "#member" },
    ],
  },
  {
    heading: "The Post",
    links: [
      { label: "Who writes here", href: "#writers" },
      { label: "Who pays for it", href: "#money" },
      { label: "Mistakes we made", href: "#mistakes" },
      { label: "Contact", href: "#contact" },
    ],
  },
];

export const legal: readonly FooterLink[] = [
  { label: "Privacy", href: "#privacy" },
  { label: "Imprint", href: "#imprint" },
];
