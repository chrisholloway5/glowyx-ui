export interface FooterLink {
  label: string;
  href: string;
}

export interface PageLink {
  title: string;
  href: string;
  /** The part of the guide it is in, such as where another part begins. */
  section?: string;
}

/** The day of the last change to the text, and not of the last build. */
export const changed = "2026-11-30";

export const locale = "en-GB";

export const previous: PageLink = { title: "How a document is stored", href: "/docs/storage" };

export const next: PageLink = {
  title: "Comments and suggestions",
  href: "/docs/comments",
};

/** Where the text of this page is written. */
export const edit = "#edit";

export const version = "3.2";

/** Those of the whole site. The licence is one of them. */
export const links: FooterLink[] = [
  { label: "MIT licence", href: "/licence" },
  { label: "Report a problem", href: "/report" },
  { label: "Security", href: "/security" },
  { label: "Privacy", href: "/privacy" },
];

export const labels = {
  /** The name of the two links, for a screen reader. */
  pages: "Pages",
  previous: "Previous",
  next: "Next",
  question: "Did this help?",
  yes: "Yes",
  no: "No",
  /** Asked after a No. The No has been sent already, so nobody has to write. */
  missing: "What was missing?",
  /** Says who reads it. */
  reader: "Those who write this guide read every line.",
  send: "Send",
  thanks: "Thank you. This is a sample, and nothing was sent.",
  failed: "That didn't get through.",
  retry: "Try again",
  /** On a later visit, in place of the question. */
  saidYes: "You said that this helped.",
  saidNo: "You said that this didn't help.",
  change: "Change your answer",
  edit: "Edit this page",
  /** Before the date. */
  changed: "Last changed",
  version: "Version",
  /** The name of the links at the very end, for a screen reader. */
  links: "Footer",
};
