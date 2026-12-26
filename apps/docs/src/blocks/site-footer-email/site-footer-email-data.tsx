/** Everything here is made up: the person, the number, and the address, which ends in a name that can't exist. */
export const text = {
  title: "A shop front, a sign, a word on a wall: tell me about it.",
  rights: "© 2026 Noor Haddad",
};

/** The one thing this footer is for. It is written in full, so that people can read, select and copy it. */
export const email = "noor@haddad-lettering.example";

export const labels = {
  copy: "Copy the address",
  copied: "Copied",
  notCopied: "Not copied: select it instead",
  /** What a mouse shows on a link that opens a new tab, and a screen reader says. */
  newTab: "opens in a new tab",
};

/** The language of the time. */
export const locale = "en-US";

/** Whether you take work now, in words, or `null`. `isFree` only colours the dot. */
export const availability: { text: string; isFree: boolean } | null = {
  text: "Free for new work from March",
  isFree: true,
};

/** Where you are, with the time there, or `null`. The zone is one of the IANA names. */
export const place: { name: string; timeZone: string } | null = {
  name: "Lisbon",
  timeZone: "Europe/Lisbon",
};

export interface FooterFact {
  text: string;
  href?: string;
  /** It leads to another site, in a new tab. */
  external?: boolean;
}
export interface FooterFacts {
  heading: string;
  lines: readonly FooterFact[];
}
/** Two to four, each with one to four lines. */
export const facts: readonly FooterFacts[] = [
  { heading: "By phone", lines: [{ text: "+351 210 555 014", href: "tel:+351210555014" }] },
  {
    heading: "The workshop",
    lines: [{ text: "Lisbon, near the river" }, { text: "Write before you come" }],
  },
  {
    heading: "Elsewhere",
    lines: [
      { text: "Photos of new work", href: "https://photos.example/noor", external: true },
      { text: "Letters by post", href: "#letters" },
    ],
  },
];

/** At the very end, such as the imprint and the privacy notice. */
export const legal: readonly { label: string; href: string }[] = [
  { label: "Imprint", href: "#imprint" },
  { label: "Privacy", href: "#privacy" },
];
