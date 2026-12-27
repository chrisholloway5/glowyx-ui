import type { VerifyCodeAction, VerifyCodeAnswer, VerifyCodeSend } from "./verify-code-form";

/*
 * Stands in for your server while the section has no `onVerify` or no `onResend`. It sends nothing and
 * confirms nothing. Delete this file once you pass functions of your own.
 *
 * Try it with one of these: `111111` is wrong, `222222` is wrong for the last time, `333333` has run out,
 * `444444` gets no answer. Every other code is taken.
 */

const codes: Partial<Record<string, VerifyCodeAnswer>> = {
  "111111": { ok: false, triesLeft: 3 },
  "222222": { ok: false, triesLeft: 0 },
  "333333": { ok: false, expired: true },
};

const pause = () => new Promise((done) => setTimeout(done, 700));

export const pretendToVerify: VerifyCodeAction = async (code) => {
  await pause();
  if (code === "444444") throw new Error("The sample pretends that no answer came.");
  return codes[code] ?? { ok: true };
};

export const pretendToSend: VerifyCodeSend = async () => {
  await pause();
  return { ok: true };
};

export const sampleNote =
  "This is a sample: no code was sent and nothing is confirmed. Pass your own functions as onVerify and onResend.";
