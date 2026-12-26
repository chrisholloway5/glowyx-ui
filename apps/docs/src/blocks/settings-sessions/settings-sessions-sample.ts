import type { FormResult } from "glowyx-ui";

// Stands in for your server. Delete this file once `onSignOut` and `onSignOutOthers` are yours.

const answer = () => new Promise((resolve) => setTimeout(resolve, 700));

/** It signs nothing out. The tablet never answers, to show what happens then. */
export async function pretendToSignOut(id: string) {
  await answer();
  return id === "tablet" ? { ok: false as const } : { ok: true as const };
}

export async function pretendToSignOutOthers(): Promise<FormResult<{ signedOut?: number }>> {
  await answer();
  return { ok: true };
}
