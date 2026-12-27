/** Set when the product stands below a path, such as "/app". */
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** The name, here and nowhere else. */
const name = "Snecklow";

export const site = {
  name,
  /** Where it stands on the web: for the links in mails, for the sitemap, and for links that people share. */
  url: "https://snecklow.example",
  description: `${name} knows who has which key: for halls, workshops and houses that many people share.`,
  /** Where people write to when nothing here helps them. */
  email: "help@snecklow.example",
  /** Who sends the mails and the bills, with the address that the law asks for in many countries. */
  address: "Snecklow Ltd, 4 Latchford Row, Bristol BS1 9XX",
  /** Your own VAT or tax number, such as "GB123456789". It stands on every bill, and the law often asks for it. */
  taxNumber: "",
  /** Of the pictures that stand beside a shared link, and of the bar round the page on a phone. */
  colour: "#4338ca",
  /** How sums, days and times are written, and whose clock they go by. */
  locale: "en-GB",
  timeZone: "Europe/London",
  currency: "GBP",
  /** The country whose telephone numbers can be written without a code. */
  country: "GB",
};

/**
 * The fewest signs of a password. The forms say it, and the server has to insist on it: lib/words.ts and the
 * stand-in both take it from here.
 */
export const passwordLength = 15;

export interface Page {
  title: string;
  /** One sentence for a search engine, and for whoever is sent the link. */
  description: string;
  href: string;
}

/** The address of a path that Next names without what the product stands below. */
export const addressOf = (path: string) => `${base}${path}`;

const page = (path: `/${string}`, title: string, description: string): Page => ({
  title,
  description,
  href: addressOf(path),
});

/** Before the door: whoever comes, signed in or not. */
export const front = {
  start: page("/", "Who has the key?", site.description),
  signIn: page(
    "/sign-in",
    "Sign in",
    `Sign in to ${name} with your email address and your password.`,
  ),
  secondStep: page(
    "/sign-in/code",
    "Second step",
    "Shows that it is you: with the code of an app, a recovery code, or a code that comes by mail.",
  ),
  signUp: page(
    "/sign-up",
    "Sign up",
    `Make an account at ${name}. It is free for the first five people of a place.`,
  ),
  inbox: page(
    "/sign-up/inbox",
    "Check your mail",
    "A mail with a link is on its way. Your account is ready as soon as you have opened it.",
  ),
  confirm: page(
    "/confirm",
    "Confirm your address",
    "Here you say that an address is yours, after you have opened the link in our mail.",
  ),
  forgotPassword: page(
    "/forgot-password",
    "Forgot your password",
    "Tell us your address, and we send you a link with which you choose a new password.",
  ),
  newPassword: page(
    "/new-password",
    "New password",
    "Choose a new password, after you have opened the link in our mail.",
  ),
  invite: page(
    "/invite",
    "Your invitation",
    "Somebody shares their keys with you. See who it is and what you may do, and then join.",
  ),
  help: page(
    "/help",
    "Locked out?",
    "What to do when a password, a phone or a mail is missing, and who helps when nothing works.",
  ),
  terms: page("/terms", "Terms", `What ${name} promises, and what it asks of you, in plain words.`),
  /** Every state of every page, for whoever builds with it. It goes with the folder stand-in. */
  sample: page(
    "/sample",
    "All states",
    "Every page in every state that it knows, all mails, and a way to begin the sample anew.",
  ),
  /** Stands for the page of your payment service that takes a card. It goes too. */
  sampleCard: page(
    "/sample/card",
    "The page of your payment service",
    "It takes the number of a card on its own site, so that none ever comes through this one.",
  ),
  privacy: page(
    "/privacy",
    "Privacy",
    `What ${name} keeps about you, where, for how long, and how you have it deleted.`,
  ),
};

/** Behind it: whoever isn't signed in is led to the sign-in page, and back again afterwards. */
export const inside = {
  keys: page("/keys", "Keys", "Every key of the place, who has it now, and since when."),
  settings: page(
    "/settings",
    "Settings",
    "All settings on one page: those of your account, and those for everybody in the place.",
  ),
  profile: page(
    "/settings/profile",
    "Profile",
    "Your name, your picture and your addresses, and what the others see of you.",
  ),
  appearance: page(
    "/settings/appearance",
    "Appearance",
    "Light or dark, the size of the text, and how dates and sums are written for you.",
  ),
  notifications: page(
    "/settings/notifications",
    "Notifications",
    "What we tell you, by which way, and when we keep quiet.",
  ),
  security: page(
    "/settings/security",
    "Security",
    "How you sign in, where you are signed in now, and what happened lately.",
  ),
  secondStepSetup: page(
    "/settings/security/second-step",
    "Set up a second step",
    "A code from your phone beside your password, so that a stolen password opens nothing.",
  ),
  recoveryCodes: page(
    "/settings/security/recovery-codes",
    "Recovery codes",
    "Ten codes to print or to put away, for the day on which your phone is gone.",
  ),
  closeAccount: page(
    "/settings/profile/close",
    "Close your account",
    "What goes with your account and what stays, before it is closed for good.",
  ),
  members: page(
    "/settings/members",
    "Members",
    "Who is in the place, what each of them may do, who was invited, and who asks to join.",
  ),
  plan: page(
    "/settings/plan",
    "Change the plan",
    "Another plan, another period or more people, with the sum for today before anything happens.",
  ),
  endPlan: page(
    "/settings/plan/end",
    "End the plan",
    "When it ends, what goes on without it, and how to come back before then.",
  ),
  bills: page(
    "/settings/billing/bills",
    "All bills",
    "Every bill of the place, to read, to print and to keep as a file.",
  ),
  payBill: page(
    "/settings/billing/pay",
    "Pay a missing bill",
    "Why a payment didn’t go through, how long everything goes on, and the shortest way to pay it.",
  ),
  billing: page(
    "/settings/billing",
    "Plan and bills",
    "What you pay for, when the next payment is due, the card, and all bills to download.",
  ),
};

/** Every page, once. Menus, mails, the sitemap and all links take the address from here. */
export const pages = { ...front, ...inside };

/** For the sitemap and the pictures of shared links. */
export const allPages = (): Page[] => Object.values(pages);

/** The path of an address without what the product stands below, for the router. */
export const pathOf = (href: string) => href.slice(base.length) || "/";

const places = new Set(Object.values(inside).map(({ href }) => href));

/**
 * Where somebody goes after signing in. `next` comes out of the address bar, where anybody can write anything, so
 * it only counts when it names a page of ours behind the door.
 */
export function goOnTo(next: string | null | undefined): string {
  if (!next) return inside.keys.href;
  const [path = "", ...rest] = next.split(/(?=[?#])/);
  const known = places.has(path.replace(/\/+$/, ""));
  return known && !/[\\\n\r\t]/.test(next) ? [path, ...rest].join("") : inside.keys.href;
}
