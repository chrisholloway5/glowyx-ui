import { SampleLogo } from "glowyx-ui";
import { CodeXmlIcon, MailIcon, RssIcon } from "lucide-react";
import type { ReactNode } from "react";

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
  /** The year as text: a clock would write another one on the server than in the browser each New Year's Eve. */
  rights: "© 2026 Quillfen",
};

export const labels = {
  /** The name of the links, for a screen reader. */
  links: "Footer",
  /** What a screen reader hears after the name in the logo. */
  home: "Home",
};

/** An `img` with the company's name as its `alt` does as well. */
export const brand: ReactNode = <SampleLogo name="Quillfen" mark={3} size="sm" />;

/** What the law asks for in your country, and where to write to. Two to seven. */
export const links: readonly FooterLink[] = [
  { label: "Terms", href: "#terms" },
  { label: "Privacy", href: "#privacy" },
  { label: "Accessibility", href: "#accessibility" },
  { label: "Contact", href: "#contact" },
];

/** Icons that lead to where else you are, or an empty list. */
export const places: readonly FooterPlace[] = [
  { label: "Our letter by email", href: "#letter", icon: <MailIcon /> },
  { label: "The news as a feed", href: "#feed", icon: <RssIcon /> },
  { label: "The source code", href: "#source", icon: <CodeXmlIcon /> },
];
