import type { NotificationActions } from "./settings-notifications";

/*
 * The section has something to fall back on while nobody passes it a function. Here the page always does, so nothing
 * of this is ever called.
 */
const nothing = async () => ({ ok: false as const });

export const pretend: NotificationActions = {
  saveTicks: nothing,
  pause: nothing,
  goOn: nothing,
  saveTimes: nothing,
};
