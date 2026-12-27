import { paper } from "./paper";

/** The words of the mails that aren't in the letters themselves. */
export const mails = {
  foot: {
    /** Why somebody gets it. */
    letter:
      "You get this letter because you asked for it on our website, and said so once more by mail.",
    confirm: "You get this mail because somebody typed this address into the form on our website.",
    unsubscribe: "End or change your letters",
    asPage: "Read it as a page",
    privacy: "Privacy",
  },
  letter: {
    line: (number: number, day: string, from: string) => `Number ${number}, ${day}. From ${from}.`,
  },
  confirm: {
    subject: "One more press, and the letters come",
    preview: "Until then we send you nothing.",
    text: `Somebody asked ${paper.name} to send these letters to this address. We hope that it was you:`,
    button: "Yes, send them",
    address: "If the button does nothing, open this address:",
    until: "The link works for two days, and once.",
    unasked:
      "It wasn’t you? Then do nothing. Without that press nothing comes, and in two days we have forgotten the address.",
  },
};
