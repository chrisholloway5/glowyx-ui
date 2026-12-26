import type { TwoStepConfirm, TwoStepStart } from "./two-step-setup-form";

/*
 * Stands in for your server while the section has no functions of yours. The key and the codes below are
 * the same for everybody, and nothing is switched on. Delete this file once you pass functions of your own.
 *
 * Try it with one of these: `111111` is wrong, `333333` has run out, `444444` gets no answer, `555555` is
 * one try too many. Every other code is taken.
 */

const pause = () => new Promise((done) => setTimeout(done, 700));

export const codes = [
  "K7M9-QX2P",
  "3FHD-T8WC",
  "R4VN-60YJ",
  "9BQE-M5KT",
  "X2CP-7GRH",
  "W8TJ-4NOD",
  "6YKA-V3QM",
  "H5RX-B9CE",
  "P7DG-2WVN",
  "J4MT-8HKY",
];

export const pretendToStart: TwoStepStart = async ({ kind, account }) => {
  await pause();
  const secret = "TOLMERE2SAMPLEKEY357NOTREAL22345";
  const name = encodeURIComponent(account);
  return kind === "app"
    ? { ok: true, data: { uri: `otpauth://totp/Tolmere:${name}?secret=${secret}&issuer=Tolmere` } }
    : { ok: true };
};

export const pretendToConfirm: TwoStepConfirm = async ({ code }) => {
  await pause();
  if (code === "444444") throw new Error("The sample pretends that no answer came.");
  if (code === "555555") return { ok: false, retryAfter: 90 };
  if (code === "111111" || code === "333333") return { ok: false, expired: code === "333333" };
  return { ok: true, data: { codes } };
};

export const pretendToMake = async () => {
  await pause();
  return { ok: true as const, data: { codes } };
};

export const sampleNote =
  "This is a sample: nothing was switched on, and these codes open nothing. Pass your own functions as onStart, onConfirm, onMakeCodes and passkey.";
