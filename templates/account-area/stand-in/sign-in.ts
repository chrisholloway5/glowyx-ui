import { notifications as firstNotifications } from "@/components/settings-notifications/settings-notifications-data";
import { goOnTo, inside, pages, passwordLength, site } from "@/content/site";
import type { Dead, GoOn, Link, LinkKind, Me, SignInService } from "@/lib/acts";
import { type Right, rightsOf, roleOf } from "@/lib/rights";
import type { Caller, CookieName } from "@/server/caller";
import { catchUp, lateBillOf } from "./billing";
import {
  addressIn,
  begin,
  counted,
  deviceOf,
  errandIn,
  giveId,
  idIn,
  idleOf,
  isSame,
  numberFor,
  personAt,
  personIn,
  placeOf,
  present,
  presentIn,
  Refused,
  remember,
  sparing,
  visitsOf,
  wordsIn,
} from "./common";
import type { Database, Errand, Person, Place, Visit } from "./database";
import { served } from "./one-by-one";
import { isFull, newPlace } from "./places";
import { dayOf } from "./plan-sum";
import { post } from "./post";
import { DAY, MINUTE } from "./sample";
import { appStepOf, codeOf, markOf, recoveryCodesOf, secretOf } from "./secrets";

const over = "That was wrong too often, or took too long. Go back and sign in once more.";
const CODE = 10 * MINUTE;
const PASSWORD_LINK = 30 * MINUTE;

/** Which people have shown their second step with this browser, for thirty days: "nour-0", and with which key. */
async function knownIn(caller: Caller): Promise<string[]> {
  return (await idIn(caller, "known"))?.split("+") ?? [];
}

/**
 * How this browser would know somebody. The number is that of the key in their app, or 0 for a code by mail: whoever
 * sets up a second step wants to be asked for that one, also where a mail was enough before.
 */
const markFor = ({ id, app }: Person) => `${id}-${app ?? 0}`;

/** Lets somebody in: with a new number each time, so that one from before the sign-in is worth nothing. */
export async function letIn(
  data: Database,
  caller: Caller,
  person: Person,
  { remembers = false, knows = false }: { remembers?: boolean; knows?: boolean } = {},
): Promise<Visit> {
  const now = Date.now();
  const before = await idIn(caller, "session");
  data.visits = data.visits.filter(({ id, endsAt }) => id !== before && endsAt > now - DAY);
  const visit: Visit = {
    ...deviceOf(caller.browser),
    id: numberFor(data, "s"),
    person: person.id,
    place: "Bristol",
    address: caller.address,
    lastActiveAt: now,
    provenAt: now,
    endsAt: now + (remembers ? 30 * DAY : idleOf(data)),
    remembers,
  };
  data.visits.push(visit);
  await giveId(caller, "session", visit.id, remembers ? 30 : undefined);
  const known = await knownIn(caller);
  // With another key it is still a device that they had before.
  if (!known.some((each) => each.startsWith(`${person.id}-`))) {
    const words = `${visit.device}, ${visit.app}`;
    remember(person, `Signed in on ${words}`);
    const facts = { device: words, place: visit.place ?? "" };
    post(data, { kind: "new-sign-in", to: person.email, name: person.profile.nickname, facts });
  }
  const mark = markFor(person);
  if (knows && !known.includes(mark)) {
    await giveId(caller, "known", [...known, mark].slice(-5).join("+"), 30);
  }
  return visit;
}

/** After a right password: in, or first to the second step. */
async function goOn(
  data: Database,
  caller: Caller,
  person: Person,
  account: string,
  remembers: boolean,
  next: string,
): Promise<GoOn> {
  const isKnown = (await knownIn(caller)).includes(markFor(person));
  if (isKnown) {
    await letIn(data, caller, person, { remembers });
    return { href: next };
  }
  const by = person.app === null ? "mail" : "app";
  const errand = begin(
    data,
    { kind: "sign-in", person: person.id, email: account, by, remember: remembers, next, round: 0 },
    CODE,
  );
  if (by === "mail") sendCode(data, person, errand);
  await giveId(caller, "sign-in", errand.id);
  return { href: pages.secondStep.href };
}

function sendCode(data: Database, person: Person, errand: Errand): void {
  errand.round = (errand.round ?? 0) + 1;
  errand.until = Date.now() + CODE;
  post(data, {
    kind: "sign-in-code",
    to: person.email,
    name: person.profile.nickname,
    errand: errand.id,
    round: errand.round,
  });
}

/** Whether an owner has paused somebody. It is said only to whoever knows the password. */
function checkWayIn(data: Database, person: Person): void {
  if (placeOf(data, person.id)?.belonging.status !== "active") {
    throw new Refused({ message: "Your way in is paused. Ask an owner of your place." });
  }
}

/** After a new password nobody finishes what was begun with the old one. */
export function endBegun(data: Database, person: Person): void {
  for (const errand of data.errands) {
    if (errand.person !== person.id) continue;
    if (errand.kind === "sign-in") errand.isUsed = true;
    if (errand.kind === "password" && !errand.isUsed) errand.isReplaced = true;
  }
  for (const visit of data.visits) if (visit.person === person.id) visit.isHalfway = false;
}

/** A password that is too short, or that everybody would try first. */
export function checkNewPassword(password: unknown, field = "password"): string {
  if (typeof password !== "string" || [...password].length < passwordLength) {
    throw new Refused({ errors: { [field]: `Use ${passwordLength} signs or more.` } });
  }
  if (password.length > 200) throw new Refused({ errors: { [field]: "That is too long." } });
  if (/^(.{1,8})\1+$/.test(password) || /password|123456|qwerty/i.test(password)) {
    throw new Refused({
      errors: { [field]: "This one was in a leak, or is easy to guess. Choose another." },
    });
  }
  return password;
}

/** Each code of an app works once. It isn't counted as a wrong one: somebody may only have been too quick. */
function spend(person: Person, step: number): void {
  if (step <= person.appStep) {
    const message = "This code was used already. Wait until your app shows the next one.";
    throw new Refused({ message, errors: { code: message } });
  }
  person.appStep = step;
}

async function isRightCode(data: Database, person: Person, way: string, typed: string) {
  const code = typed.replace(/[\s-]/g, "").toLowerCase();
  if (way === "app" && person.app !== null) {
    const step = await appStepOf(person.id, person.app, code);
    if (step === null) return false;
    spend(person, step);
    return true;
  }
  if (way !== "recovery" || !person.codes) return false;
  const all = await recoveryCodesOf(person.id, person.codes.batch);
  const at = all.findIndex((each) => each.replace("-", "") === code);
  if (at < 0 || person.codes.used.includes(at)) return false;
  person.codes.used.push(at);
  const left = String(10 - person.codes.used.length);
  const name = person.profile.nickname;
  post(data, { kind: "recovery-code-used", to: person.email, name, facts: { left } });
  return true;
}

const cookieOf: Record<LinkKind, CookieName> = {
  password: "link-password",
  confirm: "link-confirm",
  invite: "link-invite",
};

const nothing = (): never => {
  throw new Refused({ message: "Nothing is under way here any more. Begin once more." });
};

async function linkOf(
  data: Database,
  caller: Caller,
  kind: LinkKind,
  id: string,
): Promise<Link | { dead: Dead }> {
  if (kind === "invite") return inviteOf(data, caller, id);
  const errand = errandIn(data, id);
  const fits = kind === "password" ? ["password"] : ["sign-up", "confirm"];
  if (!errand || !fits.includes(errand.kind)) return { dead: "unknown" };
  if (errand.isUsed) return { dead: "used" };
  if (errand.isReplaced) return { dead: "replaced" };
  if (errand.until <= Date.now()) return { dead: "expired" };
  if (kind === "password") {
    const devices = visitsOf(data, errand.person ?? "").length;
    return { kind, account: errand.email, devices };
  }
  if (errand.kind === "confirm") {
    const by = personIn(data, errand.person)?.profile.name;
    return { kind: "confirm", of: "address", address: errand.email, by, asksPassword: false };
  }
  const isHere = (await idIn(caller, "sign-up")) === errand.id;
  return { kind: "confirm", of: "account", address: errand.email, asksPassword: !isHere };
}

export async function inviteOf(data: Database, caller: Caller, id: string) {
  const place = data.places.find(({ invited }) => invited.some((each) => each.id === id));
  const invited = place?.invited.find((each) => each.id === id);
  if (!place || !invited) return { dead: "unknown" as const };
  const here = await presentIn(data, caller);
  const owner = personAt(data, invited.email);
  const isMember = place.members.some(({ person }) => person === owner?.id);
  const state = invited.isWithdrawn
    ? "withdrawn"
    : isMember
      ? "member"
      : invited.until <= Date.now()
        ? "expired"
        : isFull(place)
          ? "full"
          : here && !isSame(here.person.email, invited.email)
            ? "other"
            : here
              ? "ready"
              : owner
                ? "known"
                : "new";
  const role = roleOf(invited.role);
  return {
    kind: "invite" as const,
    state: state as "ready",
    invitedBy: personIn(data, invited.by)?.profile.name ?? site.name,
    place: place.name,
    email: invited.email,
    signedInAs: here?.person.email ?? "",
    role: role?.name ?? "",
    roleText: role?.text ?? "",
    people: place.members.length,
    faces: place.members
      .slice(0, 4)
      .map(({ person }) => ({ name: personIn(data, person)?.profile.name ?? "" })),
    lastDay: dayOf(invited.until),
  };
}

/** The payment that is missing, for whoever can make it. */
function missingOf(place: Place, rights: readonly Right[]): Me["missing"] {
  const { bill, today } = lateBillOf(place);
  if (!bill || bill.status === "paid" || !rights.includes("bills")) return null;
  const { status, number, amount, currency, until } = bill;
  return { status, number, amount, currency, until, today };
}

/** What waits for somebody on a page of the settings. */
function marksOf({ events }: Person, { asking, plan }: Place, rights: readonly Right[]) {
  const waits = asking.length === 1 ? "1 person asks" : `${asking.length} people ask`;
  return {
    ...(events.some(({ isOdd }) => isOdd) && { [inside.security.href]: "Look at a sign-in" }),
    ...(rights.includes("manage") && asking.length > 0 && { [inside.members.href]: waits }),
    ...(rights.includes("bills") && plan.missing && { [inside.billing.href]: "Not paid" }),
  };
}

export const signInService = served<SignInService>({
  signIn: async (data, input, caller) => {
    const username = wordsIn(input.username);
    const limit = await counted(data, `password ${username} ${caller.address}`);
    // One password for a thousand names, and one name from a thousand computers.
    const others = [
      await counted(data, `passwords from ${caller.address}`, 40),
      await counted(data, `password of ${username}`, 100),
    ];
    const person = personAt(data, username);
    // Also for a name that nobody has, so that both take as long.
    const mark = await markOf(typeof input.password === "string" ? input.password : "");
    if (!person || person.mark !== mark) {
      for (const each of [limit, ...others]) each.wrong();
      throw new Refused({});
    }
    limit.right();
    checkWayIn(data, person);
    return goOn(data, caller, person, username, input.remember === true, goOnTo(input.next));
  },

  secondStep: async (data, _, caller) => {
    const errand = errandIn(data, await idIn(caller, "sign-in"));
    const person = personIn(data, errand?.person ?? null);
    if (!errand?.by || !person || errand.isUsed || errand.tries >= 5) return null;
    const left = Math.round((errand.until - Date.now()) / 1000);
    if (errand.by === "app" && left <= 0) return null;
    return {
      id: `${errand.id}`,
      by: errand.by,
      account: errand.email,
      left: 10 - (person.codes?.used.length ?? 10),
      of: 10,
      expiresIn: Math.max(0, left),
    };
  },

  sendCode: async (data, _, caller) => {
    const errand = errandIn(data, await idIn(caller, "sign-in"));
    const person = personIn(data, errand?.person ?? null);
    if (!errand || !person || errand.isUsed || errand.by !== "mail") return nothing();
    await sparing(data, `code ${person.id}`);
    sendCode(data, person, errand);
    return { expiresIn: CODE / 1000 };
  },

  checkCode: async (data, input, caller) => {
    const errand = errandIn(data, await idIn(caller, "sign-in"));
    const person = personIn(data, errand?.person ?? null);
    if (!errand || !person || errand.isUsed || errand.tries >= 5) {
      throw new Refused({ triesLeft: 0, message: over });
    }
    // Counted for the person as well: whoever knows the password could begin again after each five tries.
    const limit = await counted(data, `second ${person.id}`, 10);
    const typed = wordsIn(input.code, 40);
    if (errand.until <= Date.now()) {
      // A code can be sent again. For an app they begin once more, with the password.
      throw new Refused(errand.by === "mail" ? { expired: true } : { triesLeft: 0, message: over });
    }
    const isRight =
      errand.by === "mail"
        ? typed.replace(/\s/g, "") === (await codeOf(`${errand.id} ${errand.round}`))
        : await isRightCode(data, person, input.way, typed);
    if (!isRight) {
      limit.wrong();
      errand.tries += 1;
      const triesLeft = 5 - errand.tries;
      throw new Refused({ triesLeft, ...(triesLeft === 0 && { message: over }) });
    }
    limit.right();
    errand.isUsed = true;
    caller.setCookie("sign-in", null);
    // A code from the mail says enough for the next time. For one from the app somebody decides.
    const knows = errand.by === "mail" || input.remember === true;
    await letIn(data, caller, person, { remembers: errand.remember ?? false, knows });
    return {
      href: goOnTo(errand.next),
      ...(input.way === "recovery" && { left: 10 - (person.codes?.used.length ?? 10) }),
    };
  },

  signUp: async (data, input, caller) => {
    const email = addressIn(input.email);
    const name = wordsIn(input.name, 80);
    if (!name) throw new Refused({ errors: { name: "Enter your name." } });
    const mark = await markOf(checkNewPassword(input.password));
    await sparing(data, `sign-up ${caller.address}`);
    // From however many computers: the letterbox is somebody's, and not always theirs.
    await sparing(data, `sign-up ${email}`);
    const errand = begin(data, { kind: "sign-up", person: null, email, name, mark }, DAY);
    await giveId(caller, "sign-up", errand.id);
    sendSignUp(data, errand);
    return undefined;
  },

  inbox: async (data, _, caller) => {
    const errand = errandIn(data, await idIn(caller, "sign-up"));
    if (errand?.kind !== "sign-up") return null;
    const isOver = errand.until <= Date.now();
    return {
      id: errand.id,
      email: errand.email,
      status: errand.isUsed ? "confirmed" : isOver ? "expired" : "sent",
    };
  },

  sendInboxAgain: async (data, _, caller) => {
    const errand = errandIn(data, await idIn(caller, "sign-up"));
    if (errand?.kind !== "sign-up" || errand.isUsed) return nothing();
    await sparing(data, `sign-up ${errand.email}`);
    errand.until = Date.now() + DAY;
    sendSignUp(data, errand);
    return undefined;
  },

  changeSignUp: async (data, input, caller) => {
    const errand = errandIn(data, await idIn(caller, "sign-up"));
    if (errand?.kind !== "sign-up" || errand.isUsed) return nothing();
    const email = addressIn(input.email);
    await sparing(data, `sign-up ${caller.address}`);
    await sparing(data, `sign-up ${email}`);
    errand.isReplaced = true;
    const { person, name, mark } = errand;
    const next = begin(data, { kind: "sign-up", person, email, name, mark }, DAY);
    await giveId(caller, "sign-up", next.id);
    sendSignUp(data, next);
    return { id: next.id };
  },

  askNewPassword: async (data, input, caller) => {
    const email = addressIn(input.email);
    // By the address alone, whoever it belongs to: else the wait would tell that it has an account.
    await sparing(data, `password ${email}`);
    await sparing(data, `password from ${caller.address}`);
    const person = personAt(data, email) ?? personWithOther(data, email);
    if (person) sendPasswordLink(data, person, email);
    return undefined;
  },

  openLink: async (data, input, caller) => {
    const kind = input.kind in cookieOf ? input.kind : "password";
    const secret = wordsIn(input.secret, 100);
    const id = secret.split(".")[0] ?? "";
    const limit = await counted(data, `link ${caller.address}`, 20);
    if (!id || (await secretOf(id)) !== secret) {
      limit.wrong();
      return { dead: "unknown" };
    }
    await giveId(caller, cookieOf[kind], id, 1);
    return linkOf(data, caller, kind, id);
  },

  openedLink: async (data, input, caller) => {
    const id = await idIn(caller, cookieOf[input.kind] ?? "link-password");
    return id ? linkOf(data, caller, input.kind, id) : null;
  },

  sendLinkAgain: async (data, input, caller) => {
    const errand = errandIn(data, await idIn(caller, cookieOf[input.kind] ?? "link-password"));
    if (!errand) return nothing();
    // A newer one is on its way already, and a mail with this one would lead nowhere.
    if (errand.isReplaced && errand.kind !== "password") return nothing();
    await sparing(data, `again ${errand.email}`);
    const person = personIn(data, errand.person);
    if (errand.kind === "password" && person) sendPasswordLink(data, person, errand.to);
    else if (errand.kind === "sign-up" && !errand.isUsed) {
      errand.until = Date.now() + DAY;
      sendSignUp(data, errand);
    } else if (errand.kind === "confirm" && person && !errand.isUsed) {
      errand.until = Date.now() + DAY;
      sendConfirm(data, person, errand);
    } else return nothing();
    return undefined;
  },

  setPassword: async (data, input, caller) => {
    const id = await idIn(caller, "link-password");
    const link = id ? await linkOf(data, caller, "password", id) : { dead: "unknown" as const };
    const errand = errandIn(data, id);
    const person = personIn(data, errand?.person ?? null);
    if ("dead" in link || !errand || !person) {
      throw new Refused({ message: "This link doesn’t work any more. Ask for a new one." });
    }
    person.mark = await markOf(checkNewPassword(input.password));
    person.passwordChangedAt = Date.now();
    errand.isUsed = true;
    endBegun(data, person);
    caller.setCookie("link-password", null);
    if (input.signOutOthers !== false) {
      for (const visit of data.visits) if (visit.person === person.id) visit.isEnded = true;
    }
    remember(person, "Password changed");
    const name = person.profile.nickname;
    post(data, { kind: "password-changed", to: person.email, name });
    // The mail has shown that the address is theirs, and no more: a second step is still asked for.
    if (person.app !== null) {
      return goOn(data, caller, person, person.email, false, inside.keys.href);
    }
    await letIn(data, caller, person, { knows: true });
    return { href: inside.keys.href };
  },

  confirm: async (data, input, caller) => {
    const id = await idIn(caller, "link-confirm");
    const link = id ? await linkOf(data, caller, "confirm", id) : { dead: "unknown" as const };
    const errand = errandIn(data, id);
    if ("dead" in link || !errand || link.kind !== "confirm") {
      throw new Refused({ message: "This link doesn’t work any more." });
    }
    if (errand.kind === "confirm") {
      const person = personIn(data, errand.person);
      if (!person) return nothing();
      if (personAt(data, errand.email)) {
        throw new Refused({ message: "This address can’t be used. Take another one." });
      }
      if (person.waiting && isSame(person.waiting, errand.email)) {
        // To the old one: whoever has it hears of it, also when it was somebody else who did this.
        const { email: to, profile } = person;
        post(data, { kind: "address-changed", to, name: profile.nickname });
        person.others = [
          { address: person.email, isConfirmed: true },
          ...person.others.filter(({ address }) => !isSame(address, errand.email)),
        ];
        person.email = errand.email;
        person.waiting = null;
        remember(person, `Address changed to ${errand.email}`);
      } else {
        const other = person.others.find(({ address }) => isSame(address, errand.email));
        if (!other) throw new Refused({ message: "This address isn’t wanted any more." });
        other.isConfirmed = true;
      }
      errand.isUsed = true;
      caller.setCookie("link-confirm", null);
      return { href: `${inside.profile.href}#email` };
    }

    if (link.asksPassword) {
      const limit = await counted(data, `confirm ${errand.id}`);
      if (!input.password || (await markOf(input.password)) !== errand.mark) {
        limit.wrong();
        throw new Refused({ errors: { password: "That isn’t the password of the sign-up." } });
      }
      limit.right();
    }
    if (personAt(data, errand.email)) {
      throw new Refused({ message: "This address has an account by now. Sign in with it." });
    }
    errand.isUsed = true;
    const person = newPerson(data, errand.name ?? "", errand.email, errand.mark ?? "");
    const { nickname } = person.profile;
    data.places.push(newPlace(numberFor(data, "p"), `${nickname}’s place`, person.id));
    caller.setCookie("link-confirm", null);
    await letIn(data, caller, person, { knows: true });
    return { href: inside.keys.href };
  },

  me: async (data, _, caller): Promise<Me> => {
    const { person, place, belonging, visit } = await present(data, { ...caller, as: null });
    catchUp(data, place);
    const { name, picture } = person.profile;
    const first = place.members.find(({ role, status }) => role === "owner" && status === "active");
    const owner = personIn(data, first?.person ?? null) ?? person;
    return {
      id: person.id,
      name,
      email: person.email,
      picture,
      role: belonging.role,
      rights: rightsOf(belonging.role),
      place: place.name,
      people: place.members.length,
      keeper: { name: owner.profile.name, href: `mailto:${owner.email}` },
      endsAt: new Date(visit.endsAt).toISOString(),
      proofs: person.app === null ? ["password"] : ["password", "code"],
      appearance: person.appearance,
      marks: marksOf(person, place, rightsOf(belonging.role)),
      missing: missingOf(place, rightsOf(belonging.role)),
    };
  },

  stay: async (data, _, caller) => {
    const { visit } = await present(data, caller);
    return { endsAt: new Date(visit.endsAt).toISOString() };
  },

  signOut: async (data, _, caller) => {
    const id = await idIn(caller, "session");
    data.visits = data.visits.filter((visit) => visit.id !== id);
    caller.setCookie("session", null);
    return undefined;
  },

  signInAgain: async (data, input, caller) => {
    const id = await idIn(caller, "session");
    const visit = data.visits.find((each) => each.id === id);
    const person = personIn(data, visit?.person ?? null);
    if (!visit || !person) {
      throw new Refused({ message: "That is too long ago. Open the page for signing in." });
    }
    const limit = await counted(data, `password ${person.email} ${caller.address}`);
    if (input.password !== undefined) {
      if ((await markOf(wordsOf(input.password))) !== person.mark) {
        limit.wrong();
        throw new Refused({ errors: { password: "That isn’t your password." } });
      }
      limit.right();
      checkWayIn(data, person);
      if (person.app !== null && !(await knownIn(caller)).includes(markFor(person))) {
        visit.isHalfway = true;
        return { asksCode: true as const };
      }
    } else if (
      !visit.isHalfway ||
      !(await isRightCode(data, person, "app", wordsIn(input.code, 40)))
    ) {
      limit.wrong();
      throw new Refused({ errors: { code: "That code isn’t right." } });
    }
    limit.right();
    const fresh = await letIn(data, caller, person, { remembers: visit.remembers });
    return { endsAt: new Date(fresh.endsAt).toISOString() };
  },

  prove: async (data, input, caller) => {
    const { person, visit } = await present(data, caller);
    const limit = await counted(data, `prove ${person.id}`);
    const isRight =
      input.method === "code"
        ? await isRightCode(data, person, "app", wordsIn(input.value, 40))
        : (await markOf(wordsOf(input.value))) === person.mark;
    if (!isRight) {
      limit.wrong();
      throw new Refused({
        message: input.method === "code" ? "That code isn’t right." : "That isn’t your password.",
      });
    }
    limit.right();
    visit.provenAt = Date.now();
    return undefined;
  },
});

/** A password as it was typed, spaces and all. */
const wordsOf = (value: unknown) => (typeof value === "string" ? value.slice(0, 1000) : "");

export function newPerson(data: Database, name: string, email: string, mark: string): Person {
  const id = numberFor(data, "u");
  const person: Person = {
    id,
    profile: {
      picture: null,
      name,
      nickname: name.split(" ")[0] || name,
    },
    email,
    waiting: null,
    others: [],
    mark,
    passwordChangedAt: null,
    app: null,
    apps: 0,
    appStep: 0,
    codes: null,
    batches: 0,
    events: [],
    appearance: null,
    notifications: structuredClone(firstNotifications),
  };
  data.people.push(person);
  return person;
}

/** The one mail or the other. Whoever has signed up sees the same page after both. */
function sendSignUp(data: Database, { id, email, name }: Errand): void {
  const person = personAt(data, email);
  if (person) post(data, { kind: "have-account", to: email, name: person.profile.nickname });
  else
    post(data, { kind: "confirm-account", to: email, name: name?.split(" ")[0] ?? "", errand: id });
}

/** Another address counts once its owner has opened the link that was sent there. */
const personWithOther = (data: Database, email: string) =>
  data.people.find(({ others }) =>
    others.some(({ address, isConfirmed }) => isConfirmed && isSame(address, email)),
  );

/** `to` is the address that it was asked for with: the main one may be the one that was lost. */
export function sendPasswordLink(data: Database, person: Person, to = person.email): void {
  for (const errand of data.errands) {
    if (errand.kind === "password" && errand.person === person.id) errand.isReplaced = true;
  }
  const { email, profile } = person;
  const errand = begin(data, { kind: "password", person: person.id, email, to }, PASSWORD_LINK);
  post(data, { kind: "new-password", to, name: profile.nickname, errand: errand.id });
}

export function sendConfirm(data: Database, person: Person, errand: Errand): void {
  const facts = { by: person.profile.name };
  post(data, { kind: "confirm-address", to: errand.email, errand: errand.id, facts });
}
