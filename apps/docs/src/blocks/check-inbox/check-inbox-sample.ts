import type { CheckInboxAnswer, CheckInboxChange } from "./check-inbox-form";

/*
 * Stands in for your server while the section has no `onResend` or no `onChangeAddress`. It writes to
 * nobody. Delete this file once you pass functions of your own.
 *
 * Try it with one of these before the @ of a new address: `wait` is one try too many, `offline` gets no
 * answer.
 */

const names: Partial<Record<string, CheckInboxAnswer>> = {
  wait: { ok: false, retryAfter: 240 },
};

export const pretendToSend: CheckInboxChange = async (email) => {
  await new Promise((done) => setTimeout(done, 700));
  const name = email.split("@")[0] ?? "";
  if (name === "offline") throw new Error("The sample pretends that no answer came.");
  return names[name] ?? { ok: true };
};

export const sampleNote =
  "This is a sample: no email was sent. Pass your own functions as onResend and onChangeAddress.";
