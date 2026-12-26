import type {
  TwoStepAnswer,
  TwoStepCheck,
  TwoStepSend,
  TwoStepTap,
} from "./two-step-challenge-form";

/*
 * Stands in for your server while the section has no functions of yours. It sends nothing, asks no other
 * device and lets nobody in. Delete this file once you pass functions of your own.
 *
 * Try it with one of these: `111111` is wrong, `222222` is wrong for the last time, `333333` has run out,
 * `444444` gets no answer, `555555` is one try too many. Every other code is taken. The recovery code
 * `LAST-ONE` is the last one, `K7M9-QX2P` has been used. Every second tap is a no.
 */

const codes: Partial<Record<string, TwoStepAnswer>> = {
  "111111": { ok: false, triesLeft: 3 },
  "222222": { ok: false, triesLeft: 0 },
  "333333": { ok: false, expired: true },
  "555555": { ok: false, retryAfter: 90 },
  K7M9QX2P: { ok: false, triesLeft: 4 },
  LASTONE: { ok: true, data: { left: 0 } },
};

const pause = (time = 700) => new Promise((done) => setTimeout(done, time));

export const pretendToCheck: TwoStepCheck = async ({ code }) => {
  await pause();
  if (code === "444444") throw new Error("The sample pretends that no answer came.");
  return codes[code] ?? { ok: true, data: /\D/.test(code) ? { left: 6 } : undefined };
};

export const pretendToSend: TwoStepSend = async () => {
  await pause();
  return { ok: true };
};

let taps = 0;
export const pretendToAsk: TwoStepTap = async (_, { show }) => {
  await pause();
  show("47");
  await pause(6000);
  taps += 1;
  return taps % 2 ? { ok: true } : { ok: false, denied: true };
};

export const sampleNote =
  "This is a sample: nothing was sent or checked, and nobody is signed in. Pass your own functions as onCheck, onSend, onTap and passkey.";
