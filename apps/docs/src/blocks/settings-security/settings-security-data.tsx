/** What protects the account now. */
export interface Protection {
  /** `null` for somebody without a password. `changedAt` is left out if nobody knows. */
  password: { changedAt?: string } | null;
  /** How many passkeys there are. `null` where nobody can have one: it then has no row. */
  passkeys: number | null;
  /** What the second step is, in words: "An app on your phone". `null` for none. */
  secondStep: string | null;
  /** How many recovery codes are left. `null` for somebody who never had any. */
  recoveryCodes: number | null;
  /** Everything that is signed in, this device too. */
  devices: number;
  /** With whom somebody signs in, such as "Northpass". `null` where that isn't offered: it then has no row. */
  providers: readonly string[] | null;
}

export type RowName = keyof Protection;

export interface SecurityEvent {
  id: string;
  /** What happened: "Signed in on Phone, Tolmere app". */
  text: string;
  /** Roughly where, as a network address tells it. */
  place?: string;
  /** A moment, such as "2026-06-18T06:55:00Z". */
  at: string;
  /** Whether your server finds it odd and nobody has said yet whose it was. */
  isOdd?: boolean;
}

export const protection: Protection = {
  password: { changedAt: "2026-01-14T16:05:00Z" },
  passkeys: 3,
  secondStep: "An app on your phone",
  recoveryCodes: 2,
  devices: 5,
  providers: ["Northpass"],
};

/** The newest first. */
export const events: readonly SecurityEvent[] = [
  {
    id: "laptop",
    text: "Signed in on Laptop, Firefox",
    place: "Leeds, United Kingdom",
    at: "2026-06-18T06:55:00Z",
  },
  {
    id: "phone",
    text: "Signed in on Phone, Tolmere app",
    place: "Leeds, United Kingdom",
    at: "2026-06-12T12:04:00Z",
  },
  {
    id: "tablet",
    text: "Signed in on Tablet, Safari",
    place: "Toronto, Canada",
    at: "2026-05-30T21:06:00Z",
  },
  {
    id: "code",
    text: "Used a recovery code",
    place: "Toronto, Canada",
    at: "2026-05-30T21:05:00Z",
  },
  {
    id: "password",
    text: "Changed the password",
    place: "Leeds, United Kingdom",
    at: "2026-01-14T16:05:00Z",
  },
];

/** Where each thing is changed. On the same page it is the id of the panel. */
export const hrefs: Record<RowName, string> = {
  password: "#password",
  passkeys: "/settings/security/passkeys",
  secondStep: "/settings/security/second-step",
  recoveryCodes: "/settings/security/recovery-codes",
  devices: "#devices",
  providers: "/settings/security/providers",
};

/** Everything that ever happened. */
export const historyHref = "/settings/security/history";

/** The language of the times, and whose clock they go by. */
export const locale = "en-US";
export const timeZone = "Europe/London";

const count = (number: number, one: string, more: string) =>
  number === 1 ? `1 ${one}` : `${number} ${more}`;

/** The words of its controls. */
export const labels = {
  /** The one sentence on top, when nothing is left to do. */
  well: "Your account is well protected",
  wellText: "There is nothing to do. We write to you when something odd happens.",
  /** Where something is missing that the company decides on. */
  held: "There is nothing for you to do here",
  heldText: (by: string) => `${by} decides on the rest of how you get in.`,
  /** The same with one thing to do. */
  advice: "One thing would make your account safer",
  /** The texts and buttons of the things to do. Only the first one that fits is shown. */
  adviceText: {
    secondStep:
      "Add a second step. Whoever gets hold of your password or your email still can’t get in without your phone.",
    recoveryCodes: (left: number) =>
      left === 0
        ? "Your recovery codes are used up. Without one, a lost phone locks you out."
        : `You have ${count(left, "recovery code", "recovery codes")} left. Without one, a lost phone locks you out.`,
  },
  adviceAction: { secondStep: "Add a second step", recoveryCodes: "Make new codes" },

  rows: "How you get in",
  password: "Password",
  passkeys: "Passkeys",
  secondStep: "Second step",
  recoveryCodes: "Recovery codes",
  devices: "Devices",
  providers: "Other services",
  /** The button of each row names what it is about, since a screen reader may read it alone. */
  action: {
    password: "Change password",
    passkeys: "Manage passkeys",
    secondStep: "Change second step",
    recoveryCodes: "See recovery codes",
    devices: "See devices",
    providers: "Manage services",
  },
  /** The same while there is none. */
  addAction: {
    password: "Add a password",
    passkeys: "Add a passkey",
    secondStep: "Add a second step",
    recoveryCodes: "Make recovery codes",
    providers: "Connect a service",
  },
  passwordChanged: (when: string) => `Last changed ${when}`,
  passwordThere: "You have one.",
  noPassword: "None. You get in without one.",
  passkeyCount: (number: number) => count(number, "passkey", "passkeys"),
  noPasskeys: "None yet. One signs you in with your finger, your face or a PIN.",
  noSecondStep: "None yet",
  codesLeft: (number: number) => (number === 0 ? "None left" : `${number} left`),
  noCodes: "None yet",
  deviceCount: (number: number) =>
    number === 1 ? "Only this one is signed in" : `${number} are signed in`,
  noProviders: "None",
  /** In place of the button of a row that the company looks after. */
  managed: (by: string) => `Set by ${by}`,

  events: "What happened lately",
  eventsText: "Places come from the network and can be off by a city or two.",
  noEvents: "Nothing yet.",
  near: (place: string) => `near ${place}`,
  history: "See everything",

  odd: "Was this you?",
  oddYes: "Yes, that was me",
  oddNo: "No, secure my account",
  oddThanks: "Good. We won’t ask about it again.",
  /** What follows after "No": two or three steps, the most urgent first. */
  secure: "Secure your account",
  secureText: "Do these in turn. The first one throws out whoever is in there.",
  signOutOthers: "Sign out everywhere else",
  /** `number` is what the server has counted, `null` if it didn't. */
  signedOut: (number: number | null) =>
    number === null
      ? "All other devices were signed out."
      : `${count(number, "other device was", "other devices were")} signed out.`,
  newPassword: "Choose a new password",
  newPasswordText: "One that you use nowhere else.",
  checkProviders: "Look at the other services",
  checkProvidersText: "Take away each one that you don’t know.",
  secured: "I have done all of this",
  /** What a screen reader hears before an error, since it can't see the sign. */
  error: "Error:",
  offline: "No answer came, so it may not have changed. Try again.",
  /** When the server says that it was too often. */
  wait: "That was too often. Wait a while, and try again.",
  /** In place of the other messages, as long as nothing is passed that does it. */
  sample: "This is a sample: nobody was signed out, and nothing was saved.",
};
