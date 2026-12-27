import type { LinkKind } from "@/lib/acts";
import type { Caller } from "@/server/caller";
import { tellOfMissing } from "./billing";
import { begin, giveId, numberFor, personIn } from "./common";
import type { Database, Errand, Person, Place, Visit } from "./database";
import { newPlace } from "./places";
import { dayOf, monthsBefore, periodAfter } from "./plan-sum";
import { DAY, HOUR, MINUTE, sampleDatabase } from "./sample";
import { markOf } from "./secrets";
import { newPerson } from "./sign-in";
import { samplePassword } from "./words";

/*
 * Sets the stage: each word puts the sample into one state, so that every state of every page has an address, such as
 * /settings/billing?pretend=failed. Several stand with a "+" between them.
 */

type Setting = (data: Database, caller: Caller, rest: string) => unknown;

const yardOf = ({ places }: Database) => places.find(({ id }) => id === "yard") as Place;
const odileOf = (data: Database) => personIn(data, "odile") as Person;

/** Signs somebody in with this browser, as if they had done it yesterday. */
async function seat(data: Database, caller: Caller, person: string, endsIn = 30 * DAY) {
  const now = Date.now();
  const visit: Visit = {
    id: numberFor(data, "s"),
    person,
    device: "This computer",
    app: "Browser",
    kind: "computer",
    place: "Bristol",
    address: caller.address,
    lastActiveAt: now,
    provenAt: now - DAY,
    endsAt: now + endsIn,
    remembers: endsIn > DAY,
  };
  // "s1" is this browser too, as it was at first. Nobody sits at one computer twice.
  data.visits = data.visits.filter(({ id }) => id !== "s1");
  data.visits.push(visit);
  await giveId(caller, "session", visit.id, 30);
  return visit;
}

const as =
  (person: string): Setting =>
  (data, caller) =>
    seat(data, caller, person);

/** A link out of a mail that this browser has opened. */
const opened =
  (kind: LinkKind, make: (data: Database) => Omit<Errand, "id" | "tries" | "until">): Setting =>
  async (data, caller, state) => {
    if (state === "unknown") return giveId(caller, `link-${kind}`, "none", 1);
    const errand = begin(data, make(data), state === "expired" ? -MINUTE : 30 * MINUTE);
    if (state === "used") errand.isUsed = true;
    if (state === "replaced") errand.isReplaced = true;
    // The new account was asked for with this browser, or with another one.
    if (state === "here") await giveId(caller, "sign-up", errand.id);
    return giveId(caller, `link-${kind}`, errand.id, 1);
  };

const newcomer = async (data: Database) => ({
  kind: "sign-up" as const,
  person: null,
  email: `nell@${odileOf(data).email.split("@")[1]}`,
  name: "Nell Harkaway-Osei",
  mark: await markOf(samplePassword),
});

const settings: Record<string, Setting> = {
  /** Everything as it was at first. The numbers go on, so that an old one never names something new. */
  normal: async (data) => {
    const { count } = data;
    Object.assign(data, await sampleDatabase(), { count });
  },

  owner: as("odile"),
  admin: as("bram"),
  bookkeeping: as("imke"),
  holder: as("nour"),
  guest: as("tobiah"),
  /** Nobody, with a browser that knows nobody. */
  out: (_, caller) => {
    for (const name of ["session", "known", "sign-in", "sign-up"] as const) {
      caller.setCookie(name, null);
    }
  },
  /** Somebody who has just begun, alone in a place of their own. */
  new: async (data, caller) => {
    const { name, email, mark } = await newcomer(data);
    data.people = data.people.filter((person) => person.email !== email);
    const person = newPerson(data, name, email, mark);
    data.places.push(newPlace(numberFor(data, "p"), "Nell’s place", person.id));
    await seat(data, caller, person.id);
  },
  /** The session ends in a moment, and a warning comes first. `short:20`: in twenty seconds. */
  short: async (data, caller, rest) => {
    const lasts = (Number(rest) || 75) * 1000;
    data.pretending.idle = lasts;
    const person = data.visits.at(-1)?.person ?? "odile";
    await seat(data, caller, person, lasts);
  },
  /** Asks for no password before something dangerous, for those who want to see what comes after it. */
  proven: (data) => {
    const visit = data.visits.at(-1);
    if (visit) visit.provenAt = Date.now() + HOUR;
  },

  /** `slow:6000`, `broken:saveProfile`, `lost:changePlan`, `twice:signUp`. `*` or nothing is for all. */
  slow: (data, _, rest) => {
    data.pretending.slow = Math.min(Number(rest) || 6000, 60_000);
  },
  broken: (data, _, rest) => {
    data.pretending.broken = rest || "*";
  },
  lost: (data, _, rest) => {
    data.pretending.lost = rest || "*";
  },
  twice: (data, _, rest) => {
    data.pretending.twice = rest || "*";
  },
  "card-refused": (data) => {
    data.pretending.card = "refused";
  },
  "card-late": (data) => {
    data.pretending.card = "late";
  },
  "card-late-refused": (data) => {
    data.pretending.card = "late-refused";
  },
  "card-lost": (data) => {
    data.pretending.card = "lost";
  },

  "code-mail": async (data, caller) => {
    const email = personIn(data, "bram")?.email ?? "";
    const errand = begin(
      data,
      { kind: "sign-in", person: "bram", email, by: "mail", round: 1 },
      10 * MINUTE,
    );
    await giveId(caller, "sign-in", errand.id);
  },
  "code-app": async (data, caller) => {
    const { email } = odileOf(data);
    const errand = begin(data, { kind: "sign-in", person: "odile", email, by: "app" }, 10 * MINUTE);
    await giveId(caller, "sign-in", errand.id);
  },

  inbox: async (data, caller, state) => {
    const errand = begin(data, await newcomer(data), state === "expired" ? -MINUTE : DAY);
    if (state === "confirmed") errand.isUsed = true;
    await giveId(caller, "sign-up", errand.id);
  },
  password: opened("password", (data) => {
    const { id, email } = odileOf(data);
    return { kind: "password", person: id, email };
  }),
  confirm: async (data, caller, state) => {
    const { mark, ...rest } = await newcomer(data);
    const make = () => ({ ...rest, mark });
    await opened("confirm", make)(data, caller, state);
  },
  address: async (data, caller, state) => {
    const odile = odileOf(data);
    const email = `odile.new@${odile.email.split("@")[1]}`;
    odile.waiting = email;
    await opened("confirm", () => ({ kind: "confirm", person: odile.id, email }))(
      data,
      caller,
      state,
    );
  },
  /** `invite:new`, `:known`, `:ready`, `:other`, `:member`, `:expired`, `:withdrawn`, `:full`, `:unknown`. */
  invite: async (data, caller, state) => {
    const yard = yardOf(data);
    const host = odileOf(data).email.split("@")[1];
    const { name, email: nell, mark } = await newcomer(data);
    const hasAccount = ["known", "ready"].includes(state);
    data.people = data.people.filter((person) => person.email !== nell);
    if (hasAccount) {
      const person = newPerson(data, name, nell, mark);
      data.places.push(newPlace(numberFor(data, "p"), "Nell’s place", person.id));
      if (state === "ready") await seat(data, caller, person.id);
    }
    if (state === "other") await seat(data, caller, "nour");
    else if (state !== "ready") caller.setCookie("session", null);
    const invited = {
      id: numberFor(data, "i"),
      email: state === "member" ? `imke@${host}` : nell,
      role: "holder",
      by: "odile",
      until: Date.now() + (state === "expired" ? -DAY : 6 * DAY),
      isWithdrawn: state === "withdrawn",
    };
    yard.invited = [...yard.invited.filter(({ email }) => email !== nell), invited];
    if (state === "full") yard.plan = { ...yard.plan, plan: "cottage", status: "free" };
    await giveId(caller, "link-invite", state === "unknown" ? "none" : invited.id, 1);
  },

  /** What the yard has: a trial, a payment that is missing, a plan that ends, nothing to pay. */
  trial: (data) => {
    const yard = yardOf(data);
    const today = Date.now();
    const to = dayOf(today + 9 * DAY);
    const from = dayOf(today - 5 * DAY);
    yard.plan = { ...yard.plan, status: "trial", isTrial: true, from, to, missing: null };
    yard.plan.anchor = Number(to.slice(8));
    yard.payment = null;
    yard.bills = [];
  },
  /** `expired`: the card had run out. `stopped`: nobody has paid it, and the plan has ended over it. */
  failed: (data, _, state) => {
    const yard = yardOf(data);
    const now = Date.now();
    const [bill] = yard.bills;
    if (!bill) return;
    const day = (days: number) => dayOf(now + days * DAY);
    const isStopped = state === "stopped";
    const from = day(isStopped ? -20 : -2);
    const anchor = Number(from.slice(8));
    Object.assign(bill, { status: "failed", date: from });
    yard.plan = {
      ...yard.plan,
      status: "failed",
      from,
      to: periodAfter(from, "month", anchor),
      anchor,
      missing: {
        bill: bill.number,
        plan: yard.plan.plan,
        amount: bill.lines.reduce((sum, { amount }) => sum + amount, 0),
        reason: state === "expired" ? "expired" : "declined",
        tries: isStopped ? [from, day(-15)] : [from],
        nextTry: isStopped ? null : day(3),
        until: day(isStopped ? -6 : 12),
      },
    };
    if (state === "expired" && yard.payment?.kind === "card") {
      yard.payment.expires = monthsBefore(day(0), 1).slice(0, 7);
    }
    tellOfMissing(data, yard);
  },
  ending: (data) => {
    yardOf(data).plan.status = "ending";
  },
  free: (data) => {
    const yard = yardOf(data);
    yard.plan = { ...yard.plan, plan: "cottage", status: "free", missing: null, coming: null };
    yard.members = yard.members.filter(({ role }) => role !== "holder");
    yard.payment = null;
  },
  coming: (data) => {
    const { plan } = yardOf(data);
    plan.coming = { plan: "terrace", period: "year", seats: 10, date: plan.to };
  },
  bill: (data) => {
    yardOf(data).payment = { kind: "bill", days: 14 };
  },
};

export async function pretend(data: Database, caller: Caller, words: string): Promise<void> {
  for (const word of words.slice(0, 200).split(/[ +]/)) {
    const at = word.indexOf(":");
    const name = at < 0 ? word : word.slice(0, at);
    if (Object.hasOwn(settings, name)) {
      await settings[name]?.(data, caller, at < 0 ? "" : word.slice(at + 1));
    }
  }
}
