/*
 * The words of the two pages that the mails lead to. They stand in a file of their own, as the browser needs them, and
 * nothing else of content/words.ts.
 */

export const confirm = {
  title: "One more press",
  /** While the browser looks up which letters it is about. */
  looking: "Looking up your letters…",
  ask: "Shall these letters come to you?",
  to: (address: string) => `They go to ${address}.`,
  yes: "Yes, send them",
  no: "No, forget my address",
  busy: "One moment…",
  done: "It is certain now",
  doneText: "The next letter comes to you. Every one of them has a link that ends it.",
  change: "Change your letters",
  forgotten: "Your address is forgotten",
  forgottenText: "Nothing was sent, and nothing was kept.",
  none: "This link leads to nothing any more",
  noneText:
    "Somebody has pressed it already, or it is older than two days. Choose your letters anew.",
  choose: "Choose letters",
  failed: "That didn’t work. Try once more.",
  retry: "Try again",
};

export const yours = {
  title: "Your letters",
  text: "Take one away, take another, or end all of them.",
  none: "We don’t know whose letters these are",
  noneText:
    "The link at the foot of each letter leads here and says who you are. Open the last one, and press it.",
};
