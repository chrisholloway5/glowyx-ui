import type { ReactNode } from "react";

/** What the form says when no answer came. */
export const messageNotSent =
  "Your message wasn't sent. Check your connection and try again. What you wrote is still here.";

/** The words of the answer that takes the place of a Message Form. */
export const messageFormSentLabels = {
  sent: "We have your message",
  answer: (email: ReactNode) => <>The answer goes to {email}.</>,
  again: "Send another",
};

/** Links in the texts of a Message Form. */
export const messageFormLinks =
  "[:where(&)_:where(a)]:rounded-xs [:where(&)_:where(a)]:underline [:where(&)_:where(a)]:underline-offset-4 [:where(&)_:where(a)]:outline-ring [:where(&)_:where(a)]:focus-visible:outline-(length:--glowyx-ring-width,3px) [:where(&)_:where(a)]:focus-visible:outline-offset-2";
