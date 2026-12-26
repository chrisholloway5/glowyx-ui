import type { AccountActions } from "./settings-account";

/*
 * The section has something to fall back on while nobody passes it a function. Here the page always does, so nothing
 * of this is ever called.
 */
const nothing = async () => ({ ok: false as const });

export const pretend: AccountActions = {
  changeEmail: nothing,
  cancelChange: nothing,
  addEmail: nothing,
  removeEmail: nothing,
  makeMain: nothing,
  sendAgain: nothing,
  savePhone: nothing,
};
