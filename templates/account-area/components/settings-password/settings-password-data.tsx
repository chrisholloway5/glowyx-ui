import type { PasswordStrengthLabels } from "glowyx-ui";
import { site } from "@/content/site";

/** Whose password it is. Password managers look for their entry by it. The page passes it. */
export const account = "";

/** When it was last changed. `null` if nobody knows. */
export const changedAt: string | null = null;

/** How many other devices are signed in. */
export const devices = 0;

/** The language of the dates, and whose clock they go by. */
export const locale = site.locale;
export const timeZone = site.timeZone;

/** What the line under the new password says while somebody types. */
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
  title: "Password",
  text: "You stay signed in here when you change it.",
  /** For somebody who has none yet. `provider` is what they sign in with. */
  firstTitle: "Add a password",
  firstText: (provider: string | undefined) =>
    provider
      ? `You sign in with ${provider}. A password is a second way in.`
      : "You have none yet. It is a second way in.",
  current: "Present password",
  forgot: "Forgot it?",
  /** After that was pressed. Nobody is signed out by it. */
  forgotSent: (account: string) =>
    `We have sent a link to ${account}. You stay signed in here, and the old password works until then.`,
  noCurrent: "Enter the password you have now.",
  password: "New password",
  /** Stands under it before anything is typed. */
  hint: (minLength: number) =>
    `At least ${minLength} characters. Three words that don’t belong together will do.`,
  noPassword: "Choose a password.",
  shortPassword: (minLength: number) => `Make it at least ${minLength} characters long.`,
  weakPassword: "Others would guess this one too soon.",
  samePassword: "That is the password you have now. Choose another one.",
  signOut: "Sign out everywhere else",
  signOutWhy: (devices: number) =>
    `${
      devices === 1 ? "One other device is signed in." : `${devices} other devices are signed in.`
    } Leave this on if somebody else may know the old password.`,
  submit: "Change password",
  submitFirst: "Add the password",
  changed: (when: string) => `Last changed ${when}`,
  /** In place of the form. `signedOut` is how many devices were, `null` if the server didn't count. */
  done: (signedOut: number | null) =>
    `Your password is changed.${
      signedOut === 0
        ? ""
        : signedOut === null
          ? " All other devices were signed out."
          : signedOut === 1
            ? " One other device was signed out."
            : ` ${signedOut} other devices were signed out.`
    }`,
  doneFirst: "You can sign in with your password too from now on.",
  again: "Change it again",
  showPassword: "Show password",
  hidePassword: "Hide password",
  passwordShown: "Password is shown",
  passwordHidden: "Password is hidden",
  capsLock: "Caps Lock is on",
  /** After too many tries. `time` is a time of day, such as "2:32 PM", for a long wait with its day. */
  wait: (time: string) => `That was one try too many. It goes on at ${time}.`,
  /** What a screen reader hears before an error, since it can't see the sign. */
  error: "Error:",
  offline: "No answer came. Check your connection and try again. What you typed is still here.",
  /** In place of the other messages, as long as no `onSave` or `onForgot` is given. */
  sample: "This is a sample: nothing was changed or sent.",
};
