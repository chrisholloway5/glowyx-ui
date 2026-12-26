import { type PasswordStrengthLabels, SampleMark, SamplePortrait } from "glowyx-ui";
import type { ReactNode } from "react";
import type { Invite } from "./invite-accept-form";

export const text = {
  /** What people may do there, in one sentence. */
  role: "You join as an Editor: you can make plans and change them, but not pay the bills.",
};

export const invite: Invite = {
  inviter: { name: "Ines Farrow", picture: <SamplePortrait seed={7} crop="head" /> },
  workspace: { name: "Harbour Studio", picture: <SampleMark mark={16} className="size-8" /> },
  email: "ada@example.com",
  people: 9,
  faces: [
    { name: "Ines Farrow" },
    { name: "Tendai Muroyi" },
    { name: "Layla Haddadin" },
    { name: "Bo Ek" },
  ],
  /** The last day, as "2026-06-23". */
  lastDay: "2026-06-23",
};

/** Where somebody signs in, or changes to another account. They come back here from there. */
export const signInHref = "/sign-in";
export const switchHref = "/switch-account";

/** The sign-in page of the organisation, for a workspace that asks for that one. */
export const companyHref = "/sign-in/organisation";

/** Where “Not now” leads, and the way on from an invitation that has ended. `null` leaves both out. */
export const laterHref = "/";

/** The language of the day. */
export const locale = "en-US";

/** The words of the bars under the password. */
export const strength = {
  name: "Password strength",
  levels: ["Very weak", "Weak", "Fair", "Good", "Strong"],
  advice: {
    short: "Add another word or two.",
    common: "Choose a few rarer words.",
    personal: "Leave out names that others know.",
    repeat: "Repeating it doesn’t help.",
    sequence: "Leave out rows such as abc.",
    keyboard: "Leave out keys in a row.",
    date: "Leave out years and dates.",
  },
} satisfies Partial<PasswordStrengthLabels>;

export const labels = {
  /** The title: who, and into what. */
  title: (who: string, where: string) => `${who} invites you to ${where}`,
  people: (count: number) => (count === 1 ? "One person is there" : `${count} people are there`),
  /** Under the card. */
  until: (day: string) => `The invitation runs out on ${day}.`,
  /** For an inviting person whose address your server hasn't confirmed. */
  unconfirmed: (who: string) =>
    `We don’t know whether this is really ${who}. Join only if you expected this.`,
  join: "Join",
  later: "Not now",
  /** The same link where nobody can join any more. */
  home: "Go to the front page",
  notYou: "Not you?",
  /** The form for somebody without an account. */
  form: "Create an account and join",
  name: "Your name",
  password: "Password",
  /** Under the password, before anything is typed. */
  hint: (length: number) =>
    `At least ${length} characters. Three words that don’t belong together will do.`,
  showPassword: "Show password",
  hidePassword: "Hide password",
  passwordShown: "Password is shown",
  passwordHidden: "Password is hidden",
  capsLock: "Caps Lock is on",
  noName: "Enter your name.",
  noPassword: "Choose a password.",
  shortPassword: (length: number) => `Make it at least ${length} characters long.`,
  weakPassword: "This password is easy to guess. Make it longer.",
  signUp: "Create my account and join",
  haveAccount: "Do you have an account?",
  signIn: "Sign in",
  signInAndJoin: "Sign in and join",
  /** Signed in with another address than the one that was invited. */
  other: (invited: ReactNode, current: ReactNode | null): ReactNode => (
    <>
      The invitation went to {invited}, and you are signed in{" "}
      {current === null ? "with another address" : <>as {current}</>}.
    </>
  ),
  switch: "Change to the invited account",
  joinAs: (current: string) => (current ? `Join as ${current}` : "Join with this account"),
  askForThis: "Ask for an invitation to this address",
  /** For whom is there already. */
  memberTitle: (where: string) => `You are in ${where} already`,
  member: "There is nothing left to do here.",
  open: (where: string) => `Open ${where}`,
  /** For what leads nowhere any more. */
  expiredTitle: "This invitation has run out",
  expired: (who: string, where: string) =>
    `${who} invited you to ${where}, and invitations work for a week.`,
  askAgain: (who: string) => `Ask ${who} for a new one`,
  withdrawnTitle: "This invitation was taken back",
  withdrawn: (who: string, where: string) =>
    `${who} had invited you to ${where}. If you think that’s a mistake, write to them.`,
  fullTitle: (where: string) => `${where} is full`,
  full: (who: string) => `${who} has to make room for you first. Your invitation stays as it is.`,
  askForRoom: (who: string) => `Let ${who} know`,
  /** For a workspace that asks for the sign-in of an organisation. */
  company: (where: string) => `${where} lets people in through their organisation only.`,
  companyAction: "Go on to your organisation",
  /** The button that asks whoever invites, and what it says. */
  ask: {
    left: (seconds: number) =>
      `in ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`,
    wait: (seconds: number) =>
      `You can ask again in ${seconds === 1 ? "1 second" : `${seconds} seconds`}.`,
    sent: "Done. You get a mail as soon as there is an answer.",
    tooMany: "You have asked already. Give them a little time.",
  },
  /** Read first by a screen reader, which can't see the colour of a message. */
  error: "Error:",
  wait: (time: string) => `That was one try too many. It goes on at ${time}.`,
  goOn: "You can try again now.",
  offline: "No answer came. Check your connection and try again.",
  noScript: "Joining needs JavaScript. Switch it on and load the page again.",
};
