import type { AssistantActions } from "./settings-assistant-save";

// Stands in for your server. Delete this file once `actions` are yours.

const answer = () => new Promise((resolve) => setTimeout(resolve, 700));
const fine = async () => {
  await answer();
};

/** It changes nothing, and always says the same. */
export const pretend: AssistantActions = {
  save: fine,
  change: fine,
  forget: fine,
  forgetAll: fine,
  tryIt: async ({ manner }) => {
    await answer();
    const isShort = /brief|short/i.test(manner);
    const text = isShort
      ? "Two things: the drawings of the railing, and a word from the harbour office. Both are due on Friday."
      : "There are two things left on the footbridge. The drawings of the railing are still a draft, and Tendai has them. The harbour office hasn’t answered your letter of June 2 yet. Both are due on Friday, June 19, so it is worth asking the office today.";
    return { ok: true, data: { answer: text } };
  },
};
