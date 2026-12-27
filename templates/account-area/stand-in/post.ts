import type { Mail } from "@/mails/letters";
import { numberFor } from "./common";
import type { Database } from "./database";
import { codeOf, secretOf } from "./secrets";

const leaving: Mail[] = [];

/** Puts a mail into the letterbox of the sample. A link's secret and a code are worked out when it is opened. */
export function post(data: Database, mail: Omit<Mail, "id" | "at" | "secret">): void {
  const whole = { ...mail, id: numberFor(data, "m"), at: Date.now() };
  leaving.push(whole);
  data.post.unshift(whole);
  data.post.length = Math.min(data.post.length, 30);
}

/** What a mail has in it that isn't kept. */
export async function secretFor({ errand, round }: Pick<Mail, "errand" | "round">) {
  if (!errand) return undefined;
  return round === undefined ? secretOf(errand) : codeOf(`${errand} ${round}`);
}

/** Hands the mails on to the mail service of server/connect.ts. In a page they stay in the letterbox. */
export async function deliver(): Promise<void> {
  const mails = leaving.splice(0);
  if (typeof window !== "undefined" || mails.length === 0) return;
  const { mail } = await import("@/server/connect");
  for (const each of mails) await mail.send({ ...each, secret: await secretFor(each) });
}
