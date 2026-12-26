import type { MemberActions } from "./settings-members";
import { now } from "./settings-members-data";

// Stands in for your server. Delete this file once `actions` are yours.

const answer = () => new Promise((resolve) => setTimeout(resolve, 700));

const WEEK = 604_800_000;

/**
 * It changes nobody. Wilhelmina Rautenbach-Oosterhuizen can't be changed by it, as with a server that says no,
 * and for Rosalind Pickersgill no answer comes.
 */
async function change(ids: readonly string[]) {
  await answer();
  if (ids.length === 1 && ids[0] === "rosalind-pickersgill") throw new Error("No answer");
  const refused: Record<string, string> = {};
  for (const id of ids) {
    if (id === "wilhelmina-rautenbach-oosterhuizen") refused[id] = "They approve a plan right now.";
  }
  return { ok: true as const, data: { refused } };
}

export const pretend: MemberActions = {
  setRole: ({ ids }) => change(ids),
  suspend: ({ ids }) => change(ids),
  remove: (ids) => change(ids),
  leave: async () => {
    await answer();
  },
  sendAgain: async () => {
    await answer();
    return { ok: true, data: { expiresAt: new Date(Date.parse(now) + WEEK).toISOString() } };
  },
  withdraw: async () => {
    await answer();
  },
  answer: async () => {
    await answer();
  },
};
