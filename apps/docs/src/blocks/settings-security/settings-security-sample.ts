import type { FormResult } from "glowyx-ui";

// Stands in for your server. Delete this file once `onThatWasMe` and `onSignOutOthers` are yours.

const answer = () => new Promise((resolve) => setTimeout(resolve, 700));

export async function pretendToRemember(): Promise<FormResult<never>> {
  await answer();
  return { ok: true };
}

export async function pretendToSignOut(): Promise<FormResult<{ signedOut?: number }>> {
  await answer();
  return { ok: true };
}
