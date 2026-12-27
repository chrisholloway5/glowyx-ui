import type { SignInAction } from "./sign-in-card-form";

/*
 * Stands in for your server while the card has no `onSignIn`. It sends nothing, knows nobody and signs
 * nobody in. Delete this file once you pass a function of your own.
 *
 * Try it with one of these as the password: `wrong` is refused, `wait` is one try too many, `offline` gets
 * no answer. Any other password is taken.
 */

const passwords: Partial<Record<string, Awaited<ReturnType<SignInAction>>>> = {
  wrong: { ok: false },
  wait: { ok: false, retryAfter: 240 },
};

export const pretendToSignIn: SignInAction = async ({ password }) => {
  await new Promise((done) => setTimeout(done, 700));
  if (password === "offline") throw new Error("The sample pretends that no answer came.");
  return passwords[password] ?? { ok: true };
};

export const sampleNote =
  "This is a sample: nothing was sent and nobody is signed in. Pass your own function as onSignIn.";
