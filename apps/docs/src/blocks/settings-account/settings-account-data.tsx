import type { ReactNode } from "react";

export interface OtherAddress {
  address: string;
  /** Whether somebody has opened the link that was sent there. */
  isConfirmed: boolean;
}

export interface Account {
  /** The address that somebody signs in with, and that mails go to. */
  email: string;
  /** Whether it is confirmed. Leave it out where nobody gets in without that. */
  isConfirmed?: boolean;
  /** The one that takes its place as soon as its link was opened. */
  waiting: string | null;
  others: readonly OtherAddress[];
  /** With a plus and the code of the country: "+441134960123". Left out where the app does nothing with it. */
  phone?: string | null;
}

export const account: Account = {
  email: "ada.berg@example.com",
  waiting: null,
  others: [
    { address: "ada@harbour-studio.example", isConfirmed: true },
    { address: "ada.berg.leeds@example.net", isConfirmed: false },
  ],
  phone: "+441134960123",
};

/** The country whose numbers can be written without a code. */
export const country = "GB";

/** Where somebody closes their account. The page there asks once more. */
export const closeHref = "/settings/account/close";

/** Why it can't be closed now, and the ways to change that. `null` if it can. */
export const closeBlocked: {
  text: ReactNode;
  links: readonly { label: string; href: string }[];
} | null = {
  text: "You are the only owner of Harbour Studio. First make somebody else an owner, or close the workspace for everybody.",
  links: [
    { label: "Choose an owner", href: "/settings/members" },
    { label: "Close the workspace", href: "/settings/general#end" },
  ],
};

/** The language of the names of countries. */
export const locale = "en-US";

/** The words of its controls. */
export const labels = {
  email: "Email address",
  emailText: "You sign in with it, and all our emails go there.",
  confirmed: "Confirmed",
  notConfirmed: "Not confirmed yet",
  change: "Change",
  changeEmail: "Change your email address",
  newEmail: "New email address",
  /** `old` is the address that is there. */
  newEmailHint: (old: string) =>
    `We send a link there. Until you open it, you go on signing in with ${old}, which gets an email about the change too.`,
  sendLink: "Send the link",
  cancel: "Cancel",
  /** Beside the present address while another waits. */
  worksUntil: "You sign in with it until the new one is confirmed.",
  waiting: "Waiting for confirmation",
  waitingText:
    "Open the link in the email that we sent there. If there is none, look into the junk folder.",
  /** Names the box of the address that waits, for a screen reader. */
  waitingFor: (address: string) => `${address} is waiting for confirmation`,
  sendAgain: "Send again",
  /** Beside it, until it can be pressed again. */
  againIn: (seconds: number) =>
    `in ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`,
  againWait: (seconds: number) =>
    `You can send it again in ${seconds === 1 ? "1 second" : `${seconds} seconds`}.`,
  sentAgain: (address: string) => `A new link is on its way to ${address}.`,
  cancelChange: "Cancel the change",
  changeCanceled: (address: string) => `Nothing has changed: you sign in with ${address}.`,

  others: "Other addresses",
  othersText:
    "They get you back in when you lose the one above. No other emails go there. To take the one above away, make another one your main address first.",
  noOthers: "No other address yet.",
  addEmail: "Add an address",
  addEmailHint: "We send a link there, so that nobody adds an address of somebody else.",
  added: (address: string) => `We have sent a link to ${address}. It counts once you open it.`,
  more: (address: string) => `What to do with ${address}`,
  makeMain: "Make it my main address",
  isMain: (address: string) => `You sign in with ${address} from now on.`,
  sendLinkAgain: "Send the link again",
  remove: "Remove",
  removed: (address: string) => `${address} is gone.`,

  noEmail: "Enter an address.",
  invalidEmail: "Check the address. It should look like name@example.com.",
  sameEmail: "That is the address you have now.",
  knownEmail: "You have added this one already. Make it your main address below.",
  /** The same where one more is added. */
  isMainAlready: "You sign in with this one already.",
  isThereAlready: "This one is in the list already.",
  /** Under an address with a slip in it. `email` is a button that takes the other one. */
  suggestion: (email: ReactNode): ReactNode => <>Did you mean {email}?</>,
  useEmail: (email: string) => `Use ${email}`,
  keepEmail: (email: string) => `Keep ${email}`,

  phone: "Phone number",
  phoneText: "For a code when you can’t get in any other way. Nobody calls you there.",
  noPhone: "No number yet.",
  addPhone: "Add a number",
  changePhone: "Change your phone number",
  newPhone: "New phone number",
  savePhone: "Save the number",
  phoneSaved: (number: string) => `Codes go to ${number} from now on.`,
  noNumber: "Enter a number.",
  removePhone: "Remove your phone number",
  removePhoneAsk: "Remove this number?",
  removePhoneText: "No code can get you back in then. You can add a number again at any time.",
  phoneRemoved: "The number is gone.",
  /** In place of the button, while the second step needs the number. */
  phoneNeeded:
    "Your second step sends its codes there. Choose another second step before you remove it.",
  country: (name: string | null, code: string | null) =>
    name === null ? "Country" : `Country, ${[name, code].filter(Boolean).join(" ")}`,
  findCountry: "Find a country",
  countriesFound: (count: number) => (count === 1 ? "1 country" : `${count} countries`),
  suggested: "Suggested",
  noCountry: "No country found",
  onlyDigits: "Only digits can be typed here",
  phoneProblem: {
    short: "Some digits are missing.",
    long: "These are too many digits.",
    country: "Choose a country, or start with + and its code.",
    unsupported: "We can’t send codes to this country yet.",
    other: "This number can’t be right. Check its digits.",
  },

  close: "Close your account",
  closeText:
    "You are signed out everywhere at once, and your keys stop working. What you have planned stays with Harbour Studio, under your name.",
  closeAction: "Close my account",

  /** What a screen reader hears before an error, since it can't see the sign. */
  error: "Error:",
  offline: "No answer came, so it may not have changed. Check your connection and try again.",
  /** When the server says that it was too often. */
  wait: "That was too often. Wait a while, and try again.",
  /** When somebody closes a field while the answer is still on its way. */
  stopped:
    "You closed it before an answer came, so it may have changed. Load the page again to see.",
  retry: "Try again",
  /** In place of the other messages, as long as no `actions` are given. */
  sample: "This is a sample: nothing was sent or saved.",
};
