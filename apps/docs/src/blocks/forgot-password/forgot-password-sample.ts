import type { ForgotPasswordAction, ForgotPasswordAnswer } from "./forgot-password-form";

/*
 * Stands in for your server while the section has no `onRequest`. It writes to nobody. Delete this file
 * once you pass a function of your own.
 *
 * Try it with one of these before the @ of the address: `wait` is one try too many, `offline` gets no
 * answer. Every other address gets the same answer, as with your server.
 */

const names: Partial<Record<string, ForgotPasswordAnswer>> = {
  wait: { ok: false, retryAfter: 240 },
};

export const pretendToSend: ForgotPasswordAction = async ({ email }) => {
  await new Promise((done) => setTimeout(done, 700));
  const name = email.split("@")[0] ?? "";
  if (name === "offline") throw new Error("The sample pretends that no answer came.");
  return names[name] ?? { ok: true };
};

export const sampleNote =
  "This is a sample: no email was sent. Pass your own function as onRequest.";
