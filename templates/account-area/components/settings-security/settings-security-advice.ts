import type { Protection } from "./settings-security-data";

export type Advice = "secondStep" | "recoveryCodes";

/**
 * The one thing to do next, or `null` if nothing is left. A passkey is as good as a second step. How old a
 * password is says nothing about how good it is, so nobody is told to change one for its age.
 */
export function adviceFor({ passkeys, secondStep, recoveryCodes }: Protection): Advice | null {
  if (!secondStep && passkeys === 0) return "secondStep";
  if (secondStep && (recoveryCodes ?? 0) <= 2) return "recoveryCodes";
  return null;
}
