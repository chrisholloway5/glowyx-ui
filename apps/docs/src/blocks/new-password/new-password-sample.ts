import type { NewPasswordAction, NewPasswordAnswer } from "./new-password-form";

/*
 * Stands in for your server while the section has no `onSave`. It saves nothing and signs nobody in.
 * Delete this file once you pass a function of your own.
 *
 * Try it with a password that begins with one of these words: `same` is the old one, `wait` is one try
 * too many, `late` finds that the link has run out meanwhile, `offline` gets no answer.
 */

const words: Partial<Record<string, NewPasswordAnswer>> = {
  same: {
    ok: false,
    errors: { password: "That is the password you have had. Choose another one." },
  },
  wait: { ok: false, retryAfter: 240 },
  late: { ok: false, dead: "expired" },
};

export const pretendToSave: NewPasswordAction = async ({ password }) => {
  await new Promise((done) => setTimeout(done, 700));
  const word = password.split(" ")[0]?.toLowerCase() ?? "";
  if (word === "offline") throw new Error("The sample pretends that no answer came.");
  return words[word] ?? { ok: true };
};

export const sampleNote =
  "This is a sample: the password was sent nowhere and nothing has changed. Pass your own function as onSave.";
