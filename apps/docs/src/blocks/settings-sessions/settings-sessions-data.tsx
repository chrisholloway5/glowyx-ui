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

export const sessions: readonly Session[] = [
  {
    id: "laptop",
    device: "Laptop",
    app: "Firefox",
    kind: "computer",
    place: "Leeds, United Kingdom",
    address: "192.0.2.24",
    lastActiveAt: "2026-06-18T10:28:00Z",
    isCurrent: true,
  },
  {
    id: "phone",
    device: "Phone",
    app: "Tolmere app",
    kind: "phone",
    place: "Leeds, United Kingdom",
    address: "2001:db8:4f2a::17",
    lastActiveAt: "2026-06-18T07:41:00Z",
  },
  {
    id: "studio-server",
    device: "Studio server",
    app: "Tolmere command line",
    kind: "program",
    address: "198.51.100.8",
    lastActiveAt: "2026-06-18T02:00:00Z",
  },
  {
    id: "tablet",
    device: "Tablet",
    app: "Safari",
    kind: "tablet",
    place: "Toronto, Canada",
    address: "203.0.113.77",
    lastActiveAt: "2026-05-30T21:06:00Z",
  },
  {
    id: "unknown",
    device: "Unknown device",
    app: "Unknown browser",
    kind: "unknown",
    address: "203.0.113.140",
    lastActiveAt: "2026-02-27T18:22:00Z",
  },
];

/** The time on the page of the sample. Yours needs none: it goes by the clock. */
export const now = "2026-06-18T10:30:00Z";

/** The language of the times, and whose clock they go by. */
export const locale = "en-US";
export const timeZone = "Europe/London";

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
