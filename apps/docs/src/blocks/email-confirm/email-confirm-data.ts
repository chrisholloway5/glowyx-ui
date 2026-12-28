import type { EmailFootLink } from "glowyx-ui";

/** Everything here is made up: the firm, the people, and the addresses, whose ending can't exist. */
export const text = {
  /** The subject of the mail, too. */
  title: "Confirm your address",
  /**
   * What a list of mails shows beside the subject. Never the code: a phone that is locked would show it to
   * whoever holds it.
   */
  preview: "One step, and your Tolmere account is ready.",
  description:
    "You signed up for Tolmere with this address. Confirm that it is yours, and your account is ready.",
  /** For somebody whose address another one has typed. */
  unasked:
    "You didn’t sign up? Then somebody has mistyped their address. Leave this email alone: nothing happens without you.",
  /** Why it came. No way out is needed: it is sent once, and only when it was asked for. */
  reason: "You get this email because this address was entered at tolmere.example.",
};

/** The page behind the button. Mail programs open links to check them, so that page has to ask once more. */
export const href: string | null = "https://tolmere.example/confirm?token=5f0c9a17e2b84d63";

/** In one piece, or `null` for a mail that has only the button. */
export const code: string | null = "482915";

/** How long both of them hold. */
export const minutes = 20;

/** The host of the page that asks for the code. A phone offers to fill in only what is meant for that page. */
export const site: string | null = "tolmere.example";

/** For a change of address: the one before and the new one. `null` for somebody who signs up. */
export const change: { from: string; to: string } | null = null;

/** Your name, and your logo as whole addresses of files. Without `src` the name stands there. */
export interface MailBrand {
  name: string;
  href?: string;
  src?: string;
  /** Another one for mail programs that are dark. */
  srcDark?: string;
  width?: number;
  height?: number;
}
export const brand: MailBrand = { name: "Tolmere", href: "https://tolmere.example/" };

/** Who sends it. In many countries the law asks for an address. */
export const sender: { name: string; address?: string } = {
  name: "Tolmere Ltd",
  address: "4 Quay Row, Harlow",
};

export const links: readonly EmailFootLink[] = [
  { label: "Help", href: "https://tolmere.example/help" },
  { label: "Privacy", href: "https://tolmere.example/privacy" },
];

const span = (minutes: number) => {
  if (minutes >= 120 && minutes % 60 === 0) return `${minutes / 60} hours`;
  return minutes === 1 ? "1 minute" : `${minutes} minutes`;
};

/** The words of its parts, and those of a change of address. */
export const labels = {
  button: "Confirm this address",
  /** Above the code: when it stands alone, and when it stands under the button. */
  code: "Type this code into the page that asked for it",
  codeInstead: "Or type this code into the page that asked for it",
  /** How long it holds: the button alone, the code alone, and both. */
  buttonHolds: (minutes: number) => `The button works for ${span(minutes)}.`,
  codeHolds: (minutes: number) => `The code works for ${span(minutes)}.`,
  bothHold: (minutes: number) => `The button and the code work for ${span(minutes)}.`,
  address: "If the button does nothing, open this address:",
  changeTitle: "Confirm your new address",
  changePreview: "One step, and your Tolmere emails come here.",
  changeDescription:
    "You asked us to change the address of your Tolmere account. Until you confirm the new one, everything stays as it is.",
  changeUnasked:
    "You didn’t ask for this? Leave this email alone, and the address isn’t changed. If the account is yours, choose a new password.",
  from: "Until now",
  to: "From now on",
};
