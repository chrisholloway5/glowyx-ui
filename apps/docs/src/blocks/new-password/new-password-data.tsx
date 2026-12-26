import type { PasswordStrengthLabels } from "glowyx-ui";

export const text = {
  title: "Choose a new password",
  description: "The old one works until you have saved this one.",
};

/** Whose password it is. Yours comes from your server, which knows the link. */
export const account = "ada@example.com";

/** How many other devices are signed in. */
export const devices = 3;

/** Where a new link can be asked for, once this one no longer works. */
export const forgotHref = "/forgot-password";

/** The language of the time at which it goes on after too many tries. */
export const locale = "en-US";

/** What the line under the password says while somebody types. */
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
  /** The name of the form, for a screen reader. */
  form: "Choose a password",
  password: "New password",
  /** Stands under the password before anything is typed. */
  hint: (minLength: number) =>
    `At least ${minLength} characters. Three words that don’t belong together will do.`,
  signOut: "Sign out everywhere else",
  signOutWhy: (devices?: number) =>
    `${
      devices === undefined
        ? ""
        : devices === 1
          ? "One other device is signed in. "
          : `${devices} other devices are signed in. `
    }Leave this on if somebody else may know the old password.`,
  submit: "Save and sign in",
  showPassword: "Show password",
  hidePassword: "Hide password",
  passwordShown: "Password is shown",
  passwordHidden: "Password is hidden",
  capsLock: "Caps Lock is on",
  noPassword: "Choose a password.",
  shortPassword: (minLength: number) => `Make it at least ${minLength} characters long.`,
  weakPassword: "Others would guess this one too soon.",
  /** Read first by a screen reader, which can't see the colour of a message. */
  error: "Error:",
  /** After too many tries. `time` is a time of day, such as "2:32 PM". */
  wait: (time: string) => `That was one try too many. It goes on at ${time}.`,
  goOn: "You can try again now.",
  offline: "No answer came. Check your connection and try again. What you typed is still here.",
  /** For browsers without scripts, if the form has no `action` that works without one. */
  noScript: "Choosing a password needs JavaScript. Switch it on and open the link again.",

  /** While your server looks at the link. */
  checkingTitle: "One moment",
  checking: "We are looking at your link.",
  checkingFailed: "No answer came. Check your connection and try again.",
  checkAgain: "Try again",

  deadTitle: "This link no longer works",
  /** Why it doesn't, as your server says. */
  dead: {
    expired: "A link works for 30 minutes, and this one is older.",
    used: "A password was chosen with it already. If that wasn’t you, take a new link at once.",
    replaced: "There is a newer mail with a link of its own. Take that one, or have another sent.",
    unknown: "We don’t know it. Perhaps a part is missing: open it once more from the mail.",
  },
  /** The one button for a new link: it sends one, or leads to the page that asks for the address. */
  newLink: "Send a new link",
  askForLink: "Ask for a new link",
  resend: {
    left: (seconds: number) =>
      `in ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`,
    wait: (seconds: number) =>
      `You can send it again in ${seconds === 1 ? "1 second" : `${seconds} seconds`}.`,
    sent: "A new link is on its way to the same inbox.",
    /** When your server wants a longer pause and gives no reason. */
    tooMany: "That was one mail too many. Look for the ones that are there.",
  },
};
