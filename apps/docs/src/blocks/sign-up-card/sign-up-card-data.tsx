import type { AuthProviderOption, PasswordStrengthLabels } from "glowyx-ui";
import type { ReactNode } from "react";

export const text = {
  title: "Create your account",
  description: "Free for up to five people. No card needed.",
  /** The words of a tick that nobody has to set. */
  news: "Write to me about new things, once a month at most",
};

/** Where people go who have an account. */
export const signIn = {
  question: "Been here before?",
  action: "Sign in",
  href: "/sign-in",
};

/**
 * Accounts from elsewhere. Give each the `href` where signing up with it begins on your server: it is a
 * link then and works without a script. Its mark comes from the files that the provider gives out for this.
 */
export const providers: readonly AuthProviderOption[] = [
  { id: "northpass", name: "Northpass" },
  { id: "keyring", name: "Keyring" },
];

export const legal: ReactNode = (
  <>
    By creating an account you accept our <a href="/terms">terms</a>. What we keep about you is in
    the <a href="/privacy">privacy notes</a>.
  </>
);

/** The page that says where the mail went. */
export const inboxHref = "/check-inbox";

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
  form: "Create an account with a password",
  providers: "Accounts you can begin with",
  /** The whole name of a provider's button. */
  continueWith: (name: string) => `Continue with ${name}`,
  /** The button that shows the rest of more than five. */
  moreProviders: (count: number) => `${count} more ways`,
  or: "or",
  name: "Your name",
  email: "Email address",
  password: "Password",
  /** Stands under the password before anything is typed. */
  hint: (minLength: number) =>
    `At least ${minLength} characters. Three words that don’t belong together will do.`,
  submit: "Create account",
  showPassword: "Show password",
  hidePassword: "Hide password",
  passwordShown: "Password is shown",
  passwordHidden: "Password is hidden",
  capsLock: "Caps Lock is on",
  noName: "Enter your name, in the way you want to be called.",
  noEmail: "Enter your email address.",
  /** For what can't be an address. */
  invalidEmail: "Check the address. It should look like name@example.com.",
  /** Under an address with a slip in it. `email` is a button that takes the other one. */
  suggestion: (email: ReactNode): ReactNode => <>Did you mean {email}?</>,
  useEmail: (email: string) => `Use ${email}`,
  keepEmail: (email: string) => `Keep ${email}`,
  noPassword: "Choose a password.",
  shortPassword: (minLength: number) => `Make it at least ${minLength} characters long.`,
  weakPassword: "Others would guess this one too soon.",
  noConsent: "Tick this to go on.",
  /** Only if your server says that an address has an account, which it then tells everybody. */
  taken: "There is an account with this address.",
  takenAction: "Sign in with this address",
  /** Read first by a screen reader, which can't see the colour of a message. */
  error: "Error:",
  /** After too many tries. `time` is a time of day, such as "2:32 PM". */
  wait: (time: string) => `That was one try too many. It goes on at ${time}.`,
  goOn: "You can try again now.",
  offline: "No answer came. Check your connection and try again. What you typed is still here.",
  /** For browsers without scripts, if the form has no `action` that works without one. */
  noScript: "Creating an account needs JavaScript. Switch it on and load the page again.",
};
