import type { ReactNode } from "react";

export const text = {
  title: "Reset your password",
  description:
    "Tell us the address you sign in with. We send you a link that leads to a new password.",
};

/** The way back, for whom it came to mind. */
export const signIn = {
  question: "Remembered it?",
  action: "Sign in",
  href: "/sign-in",
};

export interface OtherWay {
  title: string;
  text: string;
  /** The words of its link, and where that leads. */
  action?: string | undefined;
  href?: string | undefined;
}

/** What helps somebody who can't open the mail. Name only what your product has. */
export const otherWays: readonly OtherWay[] = [
  {
    title: "A passkey",
    text: "It signs you in without a password, on each device that has one.",
    action: "Sign in with it",
    href: "/sign-in",
  },
  {
    title: "The owner of your workspace",
    text: "They can put a new address into your account, under People.",
  },
  {
    title: "Our team",
    text: "We ask a few things that only you can know. It takes about two days.",
    action: "Write to us",
    href: "/support",
  },
];

/** How long your link works, in minutes. */
export const linkMinutes = 30;

/** The language of the time at which it goes on after too many tries. */
export const locale = "en-US";

export const labels = {
  /** The name of the form, for a screen reader. */
  form: "Ask for a link",
  email: "Email address",
  submit: "Send the link",
  noEmail: "Enter the address you sign in with.",
  /** For what can't be an address. */
  invalidEmail: "Check the address. It should look like name@example.com.",
  /** Under an address with a slip in it. `email` is a button that takes the other one. */
  suggestion: (email: ReactNode): ReactNode => <>Did you mean {email}?</>,
  useEmail: (email: string) => `Use ${email}`,
  keepEmail: (email: string) => `Keep ${email}`,
  /** Read first by a screen reader, which can't see the colour of a message. */
  error: "Error:",
  /** After too many tries. `time` is a time of day, such as "2:32 PM". */
  wait: (time: string) => `That was one try too many. It goes on at ${time}.`,
  goOn: "You can try again now.",
  offline: "No answer came. Check your connection and try again. What you typed is still here.",
  /** For browsers without scripts, if the form has no `action` that works without one. */
  noScript: "Asking for a link needs JavaScript. Switch it on and load the page again.",

  sentTitle: "Look in your inbox",
  /** The same for every address: it tells nobody who has an account. */
  sent: (email: ReactNode, minutes: number): ReactNode => (
    <>
      If {email} has an account, a link is on its way. It works for {minutes} minutes.
    </>
  ),
  /** Stands in `sent` for an address that the page wasn't told. */
  unnamed: "that address",
  sentHint:
    "Nothing there after five minutes? Look among the junk, and whether the address is right.",
  other: "Use another address",
  othersTitle: "Can’t open that mail?",

  /** The button that sends the mail again, and what it says. */
  resend: {
    again: "Send again",
    /** Beside it while it is too early, to look at. */
    left: (seconds: number) =>
      `in ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`,
    /** The same for a screen reader. */
    wait: (seconds: number) =>
      `You can send it again in ${seconds === 1 ? "1 second" : `${seconds} seconds`}.`,
    sent: "Sent again. Only the newest link works.",
    /** When your server wants a longer pause and gives no reason. */
    tooMany: "That was one mail too many. Look for the ones that are there.",
    offline: "No answer came. Check your connection and try again.",
  },
};
