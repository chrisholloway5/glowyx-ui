import type { ReactNode } from "react";

export const text = {
  title: "Look in your inbox",
  /** Stands above the address, which has a line of its own. */
  lead: "We wrote to this address:",
  /** What to look for: who the mail is from and what its subject says. */
  mail: "It comes from Tolmere, and its subject is “Confirm your address”.",
  hint: "It can take five minutes. Look among the junk too. A company may hold it back for a while.",
  /** Under the card: how long your link works. */
  lasts: "The link in it works for one day.",
};

/** Where the mail went. Yours comes from the page before, or from your server. */
export const email = "ada@example.com";

/** For whom the way went on somewhere else, such as on their phone. */
export const signIn = {
  question: "Confirmed it already?",
  action: "Sign in",
  href: "/sign-in",
};

/** The language of the time at which it goes on after too many tries. */
export const locale = "en-US";

export const labels = {
  /** Under the card, if the page asks your server by itself. */
  goesOn: "This page goes on by itself once you have pressed it.",
  /** The way to the page for a code, if the mail holds one. */
  code: "Enter the code from the mail",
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

  change: "Wrong address?",
  /** The name of the form for another address, for a screen reader. */
  form: "Another address",
  email: "The right address",
  submit: "Send it there",
  cancel: "Leave it as it is",
  changed: (email: ReactNode): ReactNode => <>The next mail went to {email}.</>,
  noEmail: "Enter your email address.",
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

  bounced: "The mail came back, so nobody can read it there. Is the address right?",
  expired: "The link in that mail has run out. Send a new one.",
  confirmed: "Your address is confirmed. On we go.",
};
