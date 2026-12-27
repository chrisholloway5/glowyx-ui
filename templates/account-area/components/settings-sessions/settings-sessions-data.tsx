import { site } from "@/content/site";

/** A device or a program that is signed in. */
export interface Session {
  id: string;
  /** What people call it: "Laptop". */
  device: string;
  /** The browser or the app, by its name. */
  app: string;
  /** `unknown` where your server can't tell. Say so in `device` too, and don't guess. */
  kind: "computer" | "phone" | "tablet" | "program" | "unknown";
  /** Roughly where it is, as a network address tells it. */
  place?: string;
  /** The network address. */
  address?: string;
  /** A moment, such as "2026-06-18T07:41:00Z". */
  lastActiveAt: string;
  /** Whether it is the one that the page is seen on. */
  isCurrent?: boolean;
}

export const text = {
  title: "Where you are signed in",
  description:
    "Sign out what you don’t use any more, or don’t know. Places come from the network and can be off by a city or two.",
};

/** The page passes what the server knows. */
export const sessions: readonly Session[] = [];

/** The time on the page, for one that stands still. Ours goes by the clock. */
export const now = undefined;

/** The language of the times, and whose clock they go by. */
export const locale = site.locale;
export const timeZone = site.timeZone;

/** The words of its controls. */
export const labels = {
  /** The name of the list, for a screen reader. */
  list: "Signed in",
  current: "This device",
  near: (place: string) => `Near ${place}`,
  noPlace: "Place unknown",
  active: "In use now",
  /** `when` is "3 hours ago". */
  lastActive: (when: string) => `Last used ${when}`,
  /** Beside one that nobody has used for so long. */
  unused: (days: number) => `Not used for ${days} days`,
  showDetails: "Show addresses and times",
  hideDetails: "Hide addresses and times",
  noAddress: "No network address",
  signOut: "Sign out",
  /** Names the button of a row. */
  signOutOf: (name: string) => `Sign out ${name}`,
  signedOut: (name: string) => `${name} is signed out.`,
  signOutAll: (count: number) => `Sign out everywhere else (${count})`,
  askAll: (count: number) =>
    count === 1 ? "Sign out one other device?" : `Sign out ${count} other devices?`,
  askAllText:
    "Phones and programs stop at once, and have to sign in again. You stay signed in here.",
  doAll: (count: number) => (count === 1 ? "Sign it out" : `Sign out all ${count}`),
  /** `count` is what the server has counted, `null` if it didn't. */
  signedOutAll: (count: number | null) =>
    count === null
      ? "All other devices were signed out. Only this one is left."
      : count === 1
        ? "One device was signed out. Only this one is left."
        : `${count} devices were signed out. Only this one is left.`,
  cancel: "Cancel",
  retry: "Try again",
  /** In place of a button, when there is nothing else. */
  onlyHere: "You are signed in nowhere else.",
  showAll: (count: number) => `Show all ${count}`,
  /** What a screen reader hears before an error, since it can't see the sign. */
  error: "Error:",
  offline: "No answer came, so it may still be signed in. Try again.",
  /** When the server says that it was too often. */
  wait: "That was too often, so it is still signed in. Wait a while, and try again.",
  /** In place of the other messages, as long as nobody signs anything out. */
  sample: "This is a sample: nothing was signed out.",
};
