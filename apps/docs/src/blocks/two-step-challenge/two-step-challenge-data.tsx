import type { TwoStepWay } from "./two-step-challenge-form";

/** Who is signing in. */
export const account = "ada@example.com";

/** The ways that this account has, the one that worked last time first. Your server knows them. */
export const ways: readonly TwoStepWay[] = [
  { id: "app", kind: "app" },
  { id: "key", kind: "passkey" },
  { id: "phone", kind: "tap", to: "Ada’s phone" },
  { id: "text", kind: "text", to: "12" },
  { id: "codes", kind: "recovery", left: 7, of: 10 },
];

/** Where somebody goes who isn't the one above. */
export const signInHref = "/sign-in";

/** Where new recovery codes are made. */
export const newCodesHref = "/settings/two-step";

/**
 * What to have at hand for somebody without any of the ways, and where to write. Whoever has stolen a
 * password reads it too: no digits of a card, no birthday, and no mailbox but that of the account.
 */
export const support = [
  "The mailbox of the account, where we write first",
  "A device on which you have signed in before",
  "Somebody in your workspace who can speak for you",
];
export const supportHref = "/support";

/** The language of the times. */
export const locale = "en-US";

/** Your server doesn't have to say which one it is. */
const device = (to: string) => to || "your other device";
const number = (to: string) =>
  to ? `the number that ends in ${to}` : "the number of your account";

const left = (tries: number) => (tries === 1 ? "One try is left." : `${tries} tries are left.`);

/**
 * The words of each way: `name` and `hint` stand in the list, `title` and `description` above it once it
 * is chosen. `to` is what your server says of it, such as the last digits of a number.
 */
export const labels = {
  app: {
    name: "Authenticator app",
    hint: "Six digits that change all the time",
    title: "Enter the code from your app",
    description: "Open the app that makes your codes, and look for Tolmere.",
    wrong: "That isn’t the code. Take the one that stands there now.",
    expired: "That code has run out. Take the one that stands there now.",
    spent: "That was the last try with the app. Take another way.",
  },
  passkey: {
    name: "Passkey",
    hint: "Your face, your finger or a security key",
    title: "Use your passkey",
    description: "Your device asks for your face, your finger or its PIN.",
    submit: "Use my passkey",
  },
  tap: {
    name: "A tap on another device",
    hint: (to: string) => `On ${device(to)}`,
    title: (to: string) => `Say yes on ${device(to)}`,
    description: "It shows three numbers there. Pick the one that stands here.",
    submit: (to: string) => `Ask ${device(to)}`,
    /** While nobody has answered yet: said once by a screen reader, after the number. */
    waiting: (to: string) => `Pick this number on ${device(to)}.`,
    denied: "Somebody said no there. If that wasn’t you, change your password: it is known.",
    expired: "Nobody answered there in time.",
  },
  text: {
    name: "Text message",
    hint: (to: string) => `To ${number(to)}`,
    title: "Get a code by text message",
    description: (to: string) => `It goes to ${number(to)}.`,
    submit: "Send me a code",
    wrong: "That isn’t the code. Look again and type it anew.",
    expired: "This code has run out. Send a new one.",
    spent: "That was the last try with this code. Send a new one.",
  },
  recovery: {
    name: "Recovery code",
    hint: (left?: number, of?: number) =>
      left === undefined
        ? "One of those that you have saved"
        : `${left}${of === undefined ? "" : ` of ${of}`} left`,
    title: "Enter a recovery code",
    description: "One of those that you saved when you switched this on. Each works once.",
    wrong: "That is none of your codes, or you have used it already.",
    expired: "These codes no longer work, as you have made new ones.",
    spent: "That was the last try with a recovery code. Take another way.",
  },
  /** The name of the form, for a screen reader. */
  form: "Second step",
  notYou: "Not you?",
  code: "Code",
  /** The name of each box but the first, which has the name of them all. */
  digit: (index: number, length: number) => `Digit ${index + 1} of ${length}`,
  /** Under the boxes, where the last digit sends them, which people have to know before. */
  autoHint: "It is checked as soon as the last digit is there.",
  recoveryHint: "Dashes, spaces and capitals don’t matter.",
  tooShort: (length: number) => `Enter all ${length} digits.`,
  noCode: "Enter one of your recovery codes.",
  /** After a wrong code, if your server says how many tries are left. */
  left,
  remember: (days: number) => `Don’t ask on this device for ${days} days`,
  submit: "Go on",
  /** Read first by a screen reader, which can't see the colour of a message. */
  error: "Error:",
  /** After too many tries. `time` is a time of day, such as "2:32 PM". */
  wait: (time: string) => `That was one try too many. It goes on at ${time}.`,
  goOn: "You can try again now.",
  offline: "No answer came. Check your connection and try again.",
  noScript: "The second step needs JavaScript. Switch it on and load the page again.",
  /** Why a passkey led to nothing. */
  passkeyFailures: {
    canceled: "No passkey was used. Try again, or take another way.",
    timeout: "That took too long. Try again, or take another way.",
    unsupported: "Passkeys don’t work in this browser. Take another way.",
    insecure: "Passkeys don’t work on this address. Take another way.",
    refused: "This passkey wasn’t accepted. Try another one, or take another way.",
    unknown: "No answer came. Check your connection and try again.",
  },
  /** The button that sends a new code by text message, and what it says. */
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
  },
  /** The list of the other ways. */
  others: "Try another way",
  othersTitle: "Choose another way",
  back: "Go back",
  none: "I have none of these",
  /** In place of `others`, for an account with one way only. */
  cant: "I can’t do this",
  /** For whom no way is left. */
  helpTitle: "Let us make sure that it’s you",
  help: "Support can let you in again. It takes a day or two, since anybody could ask. Have this at hand:",
  helpWarning: "We never ask you for your password or for a code.",
  helpSubmit: "Write to support",
  /** After a recovery code. */
  usedTitle: "You are in",
  used: (left: number) =>
    left === 0
      ? "That was your last recovery code. Make new ones now: without them a lost phone locks you out."
      : left === 1
        ? "The code is used up, and one is left. Make new ones soon."
        : `The code is used up, and ${left} are left. Is your phone gone for good? Then switch this on anew.`,
  newCodes: "Make new codes",
};
