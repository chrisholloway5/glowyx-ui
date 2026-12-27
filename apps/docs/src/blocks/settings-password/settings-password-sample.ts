import type { FormResult } from "glowyx-ui";
import type { PasswordChange } from "./settings-password";

// Stands in for your server. Delete this file once `onSave` and `onForgot` are yours.

const pause = () => new Promise((resolve) => setTimeout(resolve, 700));

/**
 * It changes nothing. The present password `wrong` is refused, `wait` is one try too many, and for
 * `offline` no answer comes.
 */
export async function pretendToSave({ current }: PasswordChange): Promise<FormResult<never>> {
  await pause();
  if (current === "wrong") {
    return { ok: false, errors: { current: "That isn’t it. The new one is still below." } };
  }
  if (current === "wait") return { ok: false, retryAfter: 240 };
  return current === "offline" ? { ok: false } : { ok: true };
}

export async function pretendToSend(): Promise<void> {
  await pause();
}
