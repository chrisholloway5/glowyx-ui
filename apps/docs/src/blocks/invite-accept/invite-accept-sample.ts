import type { InviteAnswer } from "./invite-accept-form";

/*
 * Stands in for your server while the section has no functions of yours. Nobody joins anything and
 * nobody is asked. Delete this file once you pass functions of your own.
 *
 * Try it with a password that begins with `offline`, which gets no answer, or with `gone`: then the
 * invitation has run out meanwhile.
 */

const pause = () => new Promise((done) => setTimeout(done, 700));

export const pretendToJoin = async (values: { password?: string }): Promise<InviteAnswer> => {
  await pause();
  if (values.password?.startsWith("offline")) {
    throw new Error("The sample pretends that no answer came.");
  }
  return values.password?.startsWith("gone") ? { ok: false, state: "expired" } : { ok: true };
};

export const pretendToAsk = async () => {
  await pause();
  return { ok: true as const };
};

export const sampleNote =
  "This is a sample: nobody has joined anything. Pass your own functions as onJoin, onSignUp and onAsk.";
