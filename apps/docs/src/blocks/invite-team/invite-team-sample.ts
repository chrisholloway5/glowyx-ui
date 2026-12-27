import type { InviteActions } from "./invite-team";

// Stands in for your server. Delete this file once `actions` are yours.

const answer = () => new Promise((resolve) => setTimeout(resolve, 700));

/** It sends nothing. Try "full@example.com", which a server sends back, and "offline@example.com". */
export const pretend: InviteActions = {
  send: async ({ addresses }) => {
    await answer();
    if (addresses.includes("offline@example.com")) return { ok: false };
    const refused: Record<string, string> = {};
    if (addresses.includes("full@example.com")) {
      refused["full@example.com"] = "This mailbox is full";
    }
    return { ok: true, data: { refused } };
  },
  makeLink: async ({ role, days }) => {
    await answer();
    const endsAt = new Date(Date.now() + days * 86_400_000).toISOString();
    const url = "https://tolmere.example/join/harbour/4T7K-sample";
    return { ok: true, data: { url, role, endsAt, used: 0, max: 25 } };
  },
  endLink: async () => {
    await answer();
  },
};
