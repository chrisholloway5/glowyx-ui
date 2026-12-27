import type { FormResult } from "glowyx-ui";
import type { ProfileValues } from "./settings-profile";
import type { CheckHandle } from "./settings-profile-handle";

// Stands in for your server. Delete this file once `onSave` and `onCheckHandle` are yours.

const taken = ["harbour", "priyanka", "tendai", "tolmere"];
const answer = (after: number) => new Promise((resolve) => setTimeout(resolve, after));

/** Try "priyanka", which is taken, and "offline", for which no answer comes. */
export const pretendToCheck: CheckHandle = async (handle) => {
  await answer(600);
  if (handle === "offline") throw new Error("No answer");
  return taken.includes(handle) ? "taken" : "free";
};

/** It keeps nothing. With "offline" as the short name it fails. */
export async function pretendToSave({ handle }: ProfileValues): Promise<FormResult<never>> {
  await answer(900);
  return handle === "offline" ? { ok: false } : { ok: true };
}
