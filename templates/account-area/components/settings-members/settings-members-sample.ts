import type { MemberActions } from "./settings-members";

/*
 * The section has something to fall back on while nobody passes it a function. Here the page always does, so nothing
 * of this is ever called.
 */
const nothing = async () => ({ ok: false as const });

export const pretend: MemberActions = {
  setRole: nothing,
  suspend: nothing,
  remove: nothing,
  leave: nothing,
  sendAgain: nothing,
  withdraw: nothing,
  answer: nothing,
};
