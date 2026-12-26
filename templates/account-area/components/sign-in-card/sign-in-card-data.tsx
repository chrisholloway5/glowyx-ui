import type { AuthProviderOption } from "glowyx-ui";
import type { ReactNode } from "react";

export const text = {
  title: "Sign in to Tolmere",
};

/** Where new people go. */
export const signUp = {
  question: "New to Tolmere?",
  action: "Create an account",
  href: "/sign-up",
};

/**
 * Accounts from elsewhere. Give each the `href` where signing in with it begins on your server: it is a
 * link then and works without a script. Its mark comes from the files that the provider gives out for this.
 */
export const providers: readonly AuthProviderOption[] = [
  { id: "northpass", name: "Northpass" },
  { id: "keyring", name: "Keyring" },
];

/** Where people go who have lost their password. */
export const forgotHref = "/forgot-password";

export const legal: ReactNode = (
  <>
    By signing in you accept our <a href="/terms">terms</a>. What we keep about you is in the{" "}
    <a href="/privacy">privacy notes</a>.
  </>
);

/** The language of the time at which it goes on after too many tries. */
export const locale = "en-US";

export const labels = {
  /** The name of the form, for a screen reader. */
  form: "Sign in with a password",
  providers: "Accounts you can sign in with",
  /** The whole name of a provider's button. */
  continueWith: (name: string) => `Continue with ${name}`,
  lastUsed: "Last used",
  /** The button that shows the rest of more than five. */
  moreProviders: (count: number) => `${count} more ways`,
  or: "or",
  username: "Email address",
  password: "Password",
  forgot: "Forgot your password?",
  remember: "Stay signed in on this device",
  submit: "Sign in",
  passkey: "Use a passkey",
  /** Why a passkey led to nothing. */
  passkeyFailures: {
    canceled: "No passkey was used. Try again, or sign in another way.",
    timeout: "That took too long. Try again, or sign in another way.",
    unsupported: "Passkeys don’t work in this browser. Sign in another way.",
    insecure: "Passkeys don’t work on this address. Sign in another way.",
    refused: "This passkey wasn’t accepted. Try another one, or sign in another way.",
    unknown: "No answer came. Check your connection and try again.",
  },
  showPassword: "Show password",
  hidePassword: "Hide password",
  passwordShown: "Password is shown",
  passwordHidden: "Password is hidden",
  capsLock: "Caps Lock is on",
  noUsername: "Enter your email address.",
  noPassword: "Enter your password.",
  /** Read first by a screen reader, which can't see the colour of a message. */
  error: "Error:",
  /** The same for an address without an account and for a wrong password: nobody learns which it was. */
  wrong: "Address and password don’t match. Look at both and try again.",
  /** After too many tries. `time` is a time of day, such as "2:32 PM". */
  wait: (time: string) => `That was one try too many. It goes on at ${time}.`,
  goOn: "You can try again now.",
  offline: "No answer came. Check your connection and try again. What you typed is still here.",
  /** For browsers without scripts, if the form has no `action` that works without one. */
  noScript: "Signing in with a password needs JavaScript. Switch it on and load the page again.",
};
