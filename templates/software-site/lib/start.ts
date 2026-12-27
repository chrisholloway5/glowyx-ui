import type { SignupFormAnswer } from "glowyx-ui";
import type { Period, PlanId } from "@/content/prices";

export interface Start {
  email: string;
  plan: PlanId;
  /** How they want to pay: by the month or by the year. */
  period: Period;
}

/**
 * True for as long as nobody is behind the form: its answer says so then. Delete it once `startPlan` asks
 * your server, and TypeScript shows you the sentence that hangs on it.
 */
export const isPretend = true;

/**
 * Where a new account begins. Put a request to your server in place of what is here. `addressOf` is in
 * content/site.ts, and adds the path that the site stands below:
 *
 *   const body = JSON.stringify(start);
 *   const answer = await fetch(addressOf("/api/start"), { method: "POST", body, signal });
 *   if (answer.status === 409) return { error: "There is an account for this address already." };
 *   if (!answer.ok) throw new Error(`The server answers ${answer.status}`);
 *   return { confirm: true };
 *
 * This one only waits a moment. Two addresses show the rest: taken@example.com is known already, and
 * offline@example.com gets no answer.
 */
export async function startPlan(start: Start, signal: AbortSignal): Promise<SignupFormAnswer> {
  await new Promise((done) => setTimeout(done, 700));
  signal.throwIfAborted();
  if (start.email === "taken@example.com") {
    return { error: "There is an account for this address already." };
  }
  if (start.email === "offline@example.com") throw new Error("No server is there.");
  return { confirm: true };
}
