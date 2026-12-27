import type { NotificationActions } from "./settings-notifications";

// Stands in for your server. Delete this file once `actions` are yours.

const answer = () => new Promise((resolve) => setTimeout(resolve, 700));
const fine = async () => {
  await answer();
};
const ends: Record<string, string> = {
  hour: "2026-06-18T11:30:00Z",
  tomorrow: "2026-06-19T08:00:00Z",
  monday: "2026-06-22T08:00:00Z",
};

/** It keeps nothing. "Tips, once a month" never works, to show what happens then. */
export const pretend: NotificationActions = {
  saveTicks: async ([first]) => {
    await answer();
    return { ok: first?.row !== "tips" };
  },
  pause: async (id) => {
    await answer();
    return { ok: true, data: { until: ends[id] ?? "2026-06-19T08:00:00Z" } };
  },
  goOn: fine,
  saveTimes: fine,
};
