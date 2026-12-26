import type { AccountActions } from "./settings-account";

// Stands in for your server. Delete this file once `actions` are yours.

const answer = () => new Promise((resolve) => setTimeout(resolve, 700));
const fine = async () => {
  await answer();
};
/** Try "taken@example.com", which somebody else has, and "offline@example.com", for which no answer comes. */
const look = async (address: string) => {
  await answer();
  if (address === "taken@example.com") {
    return { ok: false as const, errors: { email: "Another account has this address already." } };
  }
  if (address === "offline@example.com") return { ok: false as const };
};

/** It sends no mail and keeps nothing. */
export const pretend: AccountActions = {
  changeEmail: look,
  cancelChange: fine,
  addEmail: look,
  removeEmail: fine,
  makeMain: fine,
  sendAgain: fine,
  savePhone: fine,
};
