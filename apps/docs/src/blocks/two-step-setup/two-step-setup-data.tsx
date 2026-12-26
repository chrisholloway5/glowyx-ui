import type { ReactNode } from "react";
import type { TwoStepKind } from "./two-step-setup-form";

export const text = {
  title: "Add a second step",
  description:
    "After your password we ask for something that only you have. Whoever learns your password still can’t get in.",
};

/** Whose account it is. It stands in the file with the recovery codes. */
export const account = "ada@example.com";

/** What your server can do. The first one is chosen at the start. */
export const kinds: readonly TwoStepKind[] = ["app", "passkey", "text"];

/** Whose numbers people can write without a code. */
export const country = "GB";

/** Where somebody goes who doesn't want to do it now. */
export const cancelHref = "/settings";

/** The name of the file with the recovery codes. */
export const fileName = "tolmere-recovery-codes.txt";

/** The language of the day in that file. */
export const locale = "en-US";

export const labels = {
  /** The name of the list of steps, for a screen reader. */
  steps: "Steps",
  choose: "Choose",
  prove: "Try it",
  save: "Save codes",
  /** What a screen reader hears of the steps. */
  progress: {
    position: (step: number, count: number) => `Step ${step} of ${count}`,
    completed: "done",
  },
  /** Above the choice. */
  kind: "Your second step",
  kinds: {
    app: {
      name: "Authenticator app",
      hint: "Six digits from an app on your phone. It works without a network.",
    },
    passkey: {
      name: "Passkey or security key",
      hint: "Your face, your finger or a key that you plug in. Nothing is safer.",
    },
    text: {
      name: "Text message",
      hint: "Better than none, but others can take over a phone number.",
    },
  },
  /** For an account that has to have a second step. `days` is how many are left. */
  required: (days: number) =>
    days === 0
      ? "Your workspace asks for this. You can go on once it is done."
      : `Your workspace asks for this. ${days === 1 ? "One day is" : `${days} days are`} left.`,
  next: "Go on",
  cancel: "Not now",
  other: "Choose something else",
  /** The second step with an app. */
  appTitle: "Connect your app",
  app: "Add Tolmere to an authenticator app, then enter the six digits that it shows.",
  /** What the picture is, for whom can't see it. */
  picture: "Code to scan with an authenticator app. The key below it says the same.",
  open: "Open an app on this device",
  scan: "Scan from another device",
  key: "Key to type instead",
  keyLabels: {
    copy: () => "Copy the key",
    copied: "Copied",
    refused: (keys: string | null) => (keys ? `Press ${keys} to copy` : "Copy it by hand"),
  },
  copied: "Copied",
  notCopied: "Not copied",
  /** The second step with a passkey. */
  passkeyTitle: "Make a passkey",
  passkey: "Your device keeps it, and asks for your face, your finger or its PIN.",
  make: "Make a passkey",
  passkeyFailures: {
    canceled: "No passkey was made. You can try again.",
    timeout: "That took too long, and no passkey was made. You can try again.",
    exists: "This device has a passkey for your account already.",
    unsupported: "Passkeys don’t work in this browser. Choose something else.",
    insecure: "Passkeys don’t work on this address. Choose something else.",
    refused: "The passkey couldn’t be saved. Try again.",
    unknown: "No answer came. Check your connection and try again.",
  },
  /** The second step with text messages, before and after the first one. */
  textTitle: "Get codes by text message",
  text: "We send a code to your phone, now and after each password.",
  phone: "Mobile number",
  phoneLabels: {
    country: (name: string | null, code: string | null) =>
      name ? `Country, ${name} ${code}` : "Country",
    search: "Find a country",
    results: (count: number) => `${count} results`,
    suggested: "Suggested",
    empty: "No country found",
    refused: "Only digits can be typed here",
    problem: () => "Enter a whole mobile number.",
  },
  noPhone: "Enter your mobile number.",
  send: "Send me a code",
  sentTitle: "Enter the code we sent",
  sent: (phone: ReactNode): ReactNode => <>It went to {phone}.</>,
  /** The form with the digits, for all that need them. */
  form: "Code",
  code: "Code",
  digit: (index: number, length: number) => `Digit ${index + 1} of ${length}`,
  hint: "It is checked as soon as the last digit is there.",
  tooShort: (length: number) => `Enter all ${length} digits.`,
  wrong: {
    app: "That isn’t the code. Take the one that stands there now. Wrong again? Let your phone set its clock by itself.",
    text: "That isn’t the code. Look again and type it anew.",
  },
  expired: "This code has run out. Send a new one.",
  turnOn: "Turn it on",
  /** The button that sends a new code by text message, and what it says. */
  resend: {
    again: "Send a new code",
    left: (seconds: number) =>
      `in ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`,
    wait: (seconds: number) =>
      `You can have a new one in ${seconds === 1 ? "1 second" : `${seconds} seconds`}.`,
    sent: "A new code is on its way. The old one no longer works.",
    tooMany: "That was one code too many. Take the newest one that you have.",
  },
  /** The last step. */
  codesTitle: "Save your recovery codes",
  codes:
    "The second step is on. Without your phone, each of these lets you in once. We show them only now.",
  /** The name of the list. */
  list: "Recovery codes",
  copy: "Copy",
  download: "Download",
  print: "Print",
  saved: "I have saved them where a lost phone doesn’t take them along",
  notSaved: "Save them first, and tick this. Without them a lost phone locks you out.",
  finish: "Finish",
  leave: {
    title: "Leave without your codes?",
    description: "The second step is on, and we can’t show you these codes again.",
    action: "Leave",
    cancel: "Stay",
  },
  /** On paper, and at the top of the file. */
  paper: (account: string, day: string) => `Recovery codes for Tolmere, ${account}, ${day}`,
  /** At the end of the file. */
  file: "Each works once, in place of the second step. Older codes no longer work.",
  doneTitle: "The second step is on",
  done: "From now on we ask for it after your password.",
  /** For somebody who left without the codes and comes back. */
  leftTitle: "You have no recovery codes",
  left: "The second step is on, and you left before they were saved. Make new ones in your settings while you can still get in.",
  /** For `only="codes"`: new codes for a second step that is on already. */
  newTitle: "New recovery codes",
  new: "As soon as you have new ones, the old ones stop working.",
  makeCodes: "Make new codes",
  newCodes: "Your old codes no longer work. Each of these lets you in once. We show them only now.",
  newDoneTitle: "Your new codes are in use",
  newDone: "Throw away the old ones: they open nothing any more.",
  /** Read first by a screen reader, which can't see the colour of a message. */
  error: "Error:",
  wait: (time: string) => `That was one try too many. It goes on at ${time}.`,
  goOn: "You can try again now.",
  offline: "No answer came. Check your connection and try again.",
  noScript: "Setting this up needs JavaScript. Switch it on and load the page again.",
};
