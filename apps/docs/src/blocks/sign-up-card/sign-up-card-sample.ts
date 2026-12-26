import type { SignUpAction, SignUpAnswer } from "./sign-up-card-form";

/*
 * Stands in for your server while the card has no `onSignUp`. It sends nothing, writes to nobody and
 * keeps no account. Delete this file once you pass a function of your own.
 *
 * Try it with one of these before the @ of the address: `leaked` has a password that others know, `wait`
 * is one try too many, `offline` gets no answer, and `taken` is what a server says that tells everybody
 * who has an account.
 */

const names: Partial<Record<string, SignUpAnswer>> = {
  leaked: {
    ok: false,
    errors: { password: "This password was in a leak from another site. Choose another one." },
  },
  wait: { ok: false, retryAfter: 240 },
  taken: { ok: false, taken: true },
};

export const pretendToSignUp: SignUpAction = async ({ email }) => {
  await new Promise((done) => setTimeout(done, 700));
  const name = email.split("@")[0] ?? "";
  if (name === "offline") throw new Error("The sample pretends that no answer came.");
  return names[name] ?? { ok: true };
};

export const sampleNote =
  "This is a sample: nothing was sent and there is no new account. Pass your own function as onSignUp.";
