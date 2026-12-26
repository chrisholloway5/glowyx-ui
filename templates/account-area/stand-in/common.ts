import type { Refusal } from "@/lib/acts";
import type { Mail } from "@/mails/letters";
import type { Caller, CookieName } from "@/server/caller";
import type { Belonging, Database, Errand, Person, Place, Visit } from "./database";
import { DAY, HOUR, MINUTE } from "./sample";
import { codeOf, sealOf, secretOf, tallyOf } from "./secrets";

/** Thrown to say no. What was counted until then is kept. */
export class Refused extends Error {
  constructor(readonly answer: Omit<Refusal, "ok">) {
    super(answer.message);
  }
}

/** Words from outside: always a text, never longer than this, and without spaces around it. */
export function wordsIn(value: unknown, most = 200): string {
  if (typeof value !== "string") return "";
  if (value.length > most) throw new Refused({ message: "That is too long." });
  return value.trim();
}

export function addressIn(value: unknown): string {
  const address = wordsIn(value, 254);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
    throw new Refused({
      errors: { email: "This isn’t a whole address, such as nell@example.com." },
    });
  }
  return address;
}

export const isSame = (one: string, other: string) => one.toLowerCase() === other.toLowerCase();

export const numberFor = (data: Database, kind: string) => {
  data.count += 1;
  return `${kind}${data.count}`;
};

/** What a cookie names, if we have written it ourselves. */
export async function idIn(caller: Caller, name: CookieName): Promise<string | null> {
  const value = caller.cookie(name);
  if (!value) return null;
  const id = value.split(".")[0] ?? "";
  return (await sealOf(id)) === value ? id : null;
}

export const giveId = async (caller: Caller, name: CookieName, id: string, days?: number) =>
  caller.setCookie(name, await sealOf(id), days);

export const personIn = ({ people }: Database, id: string | null): Person | undefined =>
  people.find((person) => person.id === id);

/** By the address that somebody signs in with. */
export const personAt = ({ people }: Database, email: string): Person | undefined =>
  people.find((person) => isSame(person.email, email));

export const placeOf = (
  data: Database,
  person: string,
): { place: Place; belonging: Belonging } | null => {
  for (const place of data.places) {
    const belonging = place.members.find((each) => each.person === person);
    if (belonging) return { place, belonging };
  }
  return null;
};

const isOver = ({ endsAt, isEnded }: Visit) => isEnded || endsAt <= Date.now();

export const visitsOf = ({ visits }: Database, person: string) =>
  visits.filter((visit) => visit.person === person && !isOver(visit));

export interface Present {
  visit: Visit;
  person: Person;
  place: Place;
  belonging: Belonging;
}

/** Whoever is signed in with this browser, or nobody. */
export async function presentIn(data: Database, caller: Caller): Promise<Present | null> {
  const id = await idIn(caller, "session");
  const visit = data.visits.find((each) => each.id === id);
  const person = visit && !isOver(visit) ? personIn(data, visit.person) : undefined;
  const at = person && placeOf(data, person.id);
  return visit && person && at?.belonging.status === "active" ? { visit, person, ...at } : null;
}

/** The first line of everything behind the door. */
export async function present(data: Database, caller: Caller): Promise<Present> {
  const found = await presentIn(data, caller);
  if (!found) throw new Refused({ signedOut: true, message: "You were signed out." });
  if (caller.as && caller.as !== found.person.id) {
    throw new Refused({
      isOther: true,
      message: `${found.person.profile.name} has signed in with this browser since. Load the page again.`,
    });
  }
  const { visit, belonging } = found;
  const now = Date.now();
  visit.lastActiveAt = now;
  belonging.lastActiveAt = now;
  if (!visit.remembers) visit.endsAt = Math.max(visit.endsAt, now + IDLE);
  return found;
}

/** Without a tick at "Stay signed in", a session ends after so long in which nothing was asked for. */
export const IDLE = 30 * MINUTE;
/** For so long after a password or a code nobody is asked for it once more. */
const TRUSTED = 10 * MINUTE;

/** For what can't be taken back, or what would lock somebody out: only for whoever has just shown who they are. */
export function proven({ visit }: Present): void {
  if (Date.now() - visit.provenAt > TRUSTED) {
    throw new Refused({ stepUp: true, message: "Show that it is you first." });
  }
}

/**
 * Counts wrong tries. After `most` of them it waits, and twice as long after each further one. It says the same
 * for a name that nobody has, or the wait would tell which ones exist.
 */
export async function counted(data: Database, what: string, most = 5) {
  const key = await tallyOf(what.toLowerCase());
  const tries = data.tries[key] ?? { count: 0, until: 0 };
  data.tries[key] = tries;
  const wait = Math.ceil((tries.until - Date.now()) / 1000);
  if (wait > 0) throw new Refused({ retryAfter: wait });
  return {
    wrong: () => {
      tries.count += 1;
      if (tries.count >= most) {
        tries.until = Date.now() + Math.min(HOUR, 30_000 * 2 ** (tries.count - most));
      }
    },
    right: () => {
      delete data.tries[key];
    },
  };
}

/** So often a mail may be asked for: three at once, and then one in a while. */
export async function sparing(data: Database, what: string) {
  const limit = await counted(data, `mail ${what}`, 4);
  limit.wrong();
}

export const errandIn = ({ errands }: Database, id: string | null): Errand | undefined =>
  errands.find((errand) => errand.id === id);

export function begin(
  data: Database,
  errand: Omit<Errand, "id" | "tries" | "until">,
  lasts: number,
): Errand {
  const now = Date.now();
  data.errands = data.errands.filter(({ until }) => until > now - DAY).slice(-60);
  const begun = { ...errand, id: numberFor(data, "e"), tries: 0, until: now + lasts };
  data.errands.push(begun);
  return begun;
}

/** Puts a mail into the letterbox of the sample. A link's secret and a code are worked out when it is opened. */
export function post(data: Database, mail: Omit<Mail, "id" | "at" | "secret">): void {
  data.post.unshift({ ...mail, id: numberFor(data, "m"), at: Date.now() });
  data.post.length = Math.min(data.post.length, 30);
}

/** What a mail has in it that isn't kept. */
export async function secretFor({ errand, round }: Pick<Mail, "errand" | "round">) {
  if (!errand) return undefined;
  return round === undefined ? secretOf(errand) : codeOf(`${errand} ${round}`);
}

export function remember(person: Person, text: string, isOdd = false): void {
  const at = new Date().toISOString();
  person.events.unshift({ id: `e${Date.now().toString(36)}`, text, place: "Bristol", at, isOdd });
  person.events.length = Math.min(person.events.length, 20);
}

/** What the browser says of itself, in words. */
export function deviceOf(browser: string): Pick<Visit, "device" | "app" | "kind"> {
  const app = /Edg\//.test(browser)
    ? "Edge"
    : /Firefox\//.test(browser)
      ? "Firefox"
      : /Chrome\//.test(browser)
        ? "Chrome"
        : /Safari\//.test(browser)
          ? "Safari"
          : "Browser";
  if (/iPad|Tablet/.test(browser)) return { device: "Tablet", app, kind: "tablet" };
  if (/iPhone|Mobile/.test(browser)) return { device: "Phone", app, kind: "phone" };
  if (/Windows/.test(browser)) return { device: "Windows computer", app, kind: "computer" };
  if (/Macintosh/.test(browser)) return { device: "Mac", app, kind: "computer" };
  if (/Linux|X11/.test(browser)) return { device: "Linux computer", app, kind: "computer" };
  return { device: "Unknown device", app, kind: "unknown" };
}
