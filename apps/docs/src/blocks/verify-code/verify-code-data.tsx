import type { ReactNode } from "react";

export const text = {
  title: "Enter the code",
  /** Under the card: how long a code works. With `expiresIn` the time of day stands there. */
  lasts: "A code works for ten minutes.",
};

/** Where the code went: an address, or a number of which you may hide the last digits. */
export const to = "ada@example.com";

/** Where somebody goes whose address or number that isn't. */
export const changeHref = "/sign-up";

/** The language of the times. */
export const locale = "en-US";

export const labels = {
  /** The name of the form, for a screen reader. */
  form: "Code",
  sentTo: (to: ReactNode, length: number): ReactNode => (
    <>
      We sent {length} digits to {to}.
    </>
  ),
  change: "Not yours?",
  code: "Code",
  /** The name of each box but the first, which has the name of them all. */
  digit: (index: number, length: number) => `Digit ${index + 1} of ${length}`,
  /** Under the boxes. People have to know this before they type the last one. */
  hint: "It is checked as soon as the last digit is there.",
  submit: "Go on",
  tooShort: (length: number) => `Enter all ${length} digits.`,
  wrong: "That isn’t the code. Look again and type it anew.",
  /** After `wrong`, if your server says how many tries are left. */
  left: (tries: number) => (tries === 1 ? "One try is left." : `${tries} tries are left.`),
  spent: "That was the last try with this code. Send a new one.",
  expired: "This code has run out. Send a new one.",
  /** Read first by a screen reader, which can't see the colour of a message. */
  error: "Error:",
  /** After too many tries. `time` is a time of day, such as "2:32 PM". */
  wait: (time: string) => `That was one try too many. It goes on at ${time}.`,
  goOn: "You can try again now.",
  offline: "No answer came. Check your connection and try again. The code is still here.",
  until: (time: string) => `This code works until ${time}.`,
  noScript: "Entering a code needs JavaScript. Switch it on and load the page again.",
  /** The button that sends a new code, and what it says. */
  resend: {
    again: "Send a new code",
    /** Beside it while it is too early, to look at. */
    left: (seconds: number) =>
      `in ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`,
    /** The same for a screen reader. */
    wait: (seconds: number) =>
      `You can have a new one in ${seconds === 1 ? "1 second" : `${seconds} seconds`}.`,
    sent: "A new code is on its way. The old one no longer works.",
    /** When your server wants a longer pause and gives no reason. */
    tooMany: "That was one code too many. Take the newest one that you have.",
    offline: "No answer came. Check your connection and try again.",
  },
  /** The button that has the code said by a call, if you offer that. */
  call: {
    again: "Call me instead",
    sent: "We are calling you now. Have something to write at hand.",
  },
};
