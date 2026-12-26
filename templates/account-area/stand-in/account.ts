import { site } from "@/content/site";
import type { AccountService } from "@/lib/acts";
import type { Service } from "@/server/caller";
import {
  addressIn,
  begin,
  counted,
  isSame,
  personAt,
  placeOf,
  post,
  present,
  proven,
  Refused,
  remember,
  sparing,
  visitsOf,
  wordsIn,
} from "./common";
import type { Database, Person } from "./database";
import { act } from "./one-by-one";
import { DAY } from "./sample";
import { appCodeOf, appUri, markOf, recoveryCodesOf } from "./secrets";
import { checkNewPassword, sendConfirm } from "./sign-in";

/** Whoever leaves must not leave a place without anybody who looks after it. */
export const isLastOwner = (data: Database, person: string): boolean => {
  const at = placeOf(data, person);
  if (at?.belonging.role !== "owner" || at.belonging.status !== "active") return false;
  return !at.place.members.some(
    (each) => each.person !== person && each.role === "owner" && each.status === "active",
  );
};

function askToConfirm(data: Database, person: Person, address: string): void {
  for (const errand of data.errands) {
    const isIt = errand.kind === "confirm" && errand.person === person.id;
    if (isIt && isSame(errand.email, address)) errand.isReplaced = true;
  }
  const errand = begin(data, { kind: "confirm", person: person.id, email: address }, DAY);
  sendConfirm(data, person, errand);
}

const tell = (
  data: Database,
  { email, profile }: Person,
  kind: Parameters<typeof post>[1]["kind"],
) => post(data, { kind, to: email, name: profile.nickname });

/** Forgets the links that were sent to an address which isn't wanted any more. */
function dropLinks(data: Database, person: Person, address: string): void {
  data.errands = data.errands.filter(
    ({ kind, person: whose, email }) =>
      !(kind === "confirm" && whose === person.id && isSame(email, address)),
  );
}

export const accountService: Service<AccountService> = {
  profile: act(async (data, _, caller) => {
    const { person, place } = await present(data, caller);
    const { profile, email, waiting, others, phone } = person;
    return {
      profile,
      account: { email, isConfirmed: true, waiting, others, phone },
      isPhoneNeeded: false,
      closeBlocked:
        isLastOwner(data, person.id) && place.members.length > 1
          ? `You are the only owner of ${place.name}. Make somebody else an owner first, or nobody could look after it.`
          : null,
    };
  }),

  saveProfile: act(async (data, input, caller) => {
    const { person } = await present(data, caller);
    const { profile } = person;
    const name = input.name === undefined ? profile.name : wordsIn(input.name, 80);
    if (!name) throw new Refused({ errors: { name: "Enter your name." } });
    const handle = input.handle === undefined ? profile.handle : wordsIn(input.handle, 40);
    if (!/^[a-z\d][a-z\d-]{1,38}$/.test(handle)) {
      throw new Refused({ errors: { handle: "Use small letters, digits and hyphens." } });
    }
    if (data.people.some((other) => other !== person && other.profile.handle === handle)) {
      throw new Refused({ errors: { handle: "Somebody else has this one." } });
    }
    const { picture } = input;
    if (
      picture &&
      !/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z\d+/=]{1,200000}$/.test(picture)
    ) {
      throw new Refused({ errors: { picture: "This picture can’t be used." } });
    }
    const links = Array.isArray(input.links) ? input.links : profile.links;
    person.profile = {
      picture: picture === undefined ? profile.picture : picture,
      name,
      nickname: input.nickname === undefined ? profile.nickname : wordsIn(input.nickname, 40),
      handle,
      job: input.job === undefined ? profile.job : wordsIn(input.job, 80),
      about: input.about === undefined ? profile.about : wordsIn(input.about, 600),
      links: links
        .slice(0, 5)
        .map((each) => wordsIn(each, 300))
        .filter((each) => /^https?:\/\//.test(each)),
    };
    return person.profile;
  }),

  isHandleFree: act(async (data, input, caller) => {
    const { person } = await present(data, caller);
    const handle = wordsIn(input.handle, 40);
    return !data.people.some((other) => other !== person && other.profile.handle === handle);
  }),

  changeEmail: act(async (data, input, caller) => {
    const now = await present(data, caller);
    const { person } = now;
    const address = addressIn(input.address);
    if (isSame(address, person.email)) {
      throw new Refused({ errors: { email: "This is the address that you have." } });
    }
    proven(now);
    await sparing(data, `address ${person.id}`);
    person.waiting = address;
    askToConfirm(data, person, address);
    tell(data, person, "address-changes");
    return undefined;
  }),

  cancelEmailChange: act(async (data, _, caller) => {
    const { person } = await present(data, caller);
    if (person.waiting) dropLinks(data, person, person.waiting);
    person.waiting = null;
    return undefined;
  }),

  addEmail: act(async (data, input, caller) => {
    const now = await present(data, caller);
    const { person } = now;
    const address = addressIn(input.address);
    const has = [person.email, ...person.others.map((other) => other.address)];
    if (has.some((each) => isSame(each, address))) {
      throw new Refused({ errors: { email: "You have this one already." } });
    }
    if (person.others.length >= 5)
      throw new Refused({ message: "Five more addresses are the most." });
    proven(now);
    await sparing(data, `address ${person.id}`);
    // Whether somebody else has it isn't said. Its owner finds a mail, and nothing happens without them.
    person.others = [...person.others, { address, isConfirmed: false }];
    askToConfirm(data, person, address);
    return undefined;
  }),

  removeEmail: act(async (data, input, caller) => {
    const now = await present(data, caller);
    proven(now);
    const address = wordsIn(input.address, 254);
    dropLinks(data, now.person, address);
    now.person.others = now.person.others.filter((other) => !isSame(other.address, address));
    return undefined;
  }),

  makeMainEmail: act(async (data, input, caller) => {
    const now = await present(data, caller);
    const { person } = now;
    const other = person.others.find(({ address }) => isSame(address, wordsIn(input.address, 254)));
    if (!other?.isConfirmed) throw new Refused({ message: "Confirm this address first." });
    if (personAt(data, other.address))
      throw new Refused({ message: "This address can’t be used." });
    proven(now);
    tell(data, person, "address-changes");
    person.others = [
      { address: person.email, isConfirmed: true },
      ...person.others.filter((each) => each !== other),
    ];
    person.email = other.address;
    person.waiting = null;
    remember(person, `Address changed to ${other.address}`);
    return undefined;
  }),

  sendEmailLink: act(async (data, input, caller) => {
    const { person } = await present(data, caller);
    const address = wordsIn(input.address, 254);
    const isTheirs =
      (person.waiting && isSame(person.waiting, address)) ||
      person.others.some((other) => !other.isConfirmed && isSame(other.address, address));
    if (!isTheirs) throw new Refused({ message: "Nothing waits for this address." });
    await sparing(data, `address ${person.id}`);
    askToConfirm(data, person, address);
    return undefined;
  }),

  savePhone: act(async (data, input, caller) => {
    const now = await present(data, caller);
    const phone = input.phone === null ? null : wordsIn(input.phone, 20);
    if (phone !== null && !/^\+\d{7,15}$/.test(phone)) {
      throw new Refused({ errors: { phone: "This isn’t a whole number." } });
    }
    now.person.phone = phone;
    return undefined;
  }),

  closeAccount: act(async (data, _, caller) => {
    const now = await present(data, caller);
    const { person, place } = now;
    if (isLastOwner(data, person.id) && place.members.length > 1) {
      throw new Refused({
        message: `You are the only owner of ${place.name}. Make somebody else an owner first.`,
      });
    }
    proven(now);
    tell(data, person, "account-closed");
    data.people = data.people.filter((other) => other !== person);
    data.visits = data.visits.filter((visit) => visit.person !== person.id);
    data.errands = data.errands.filter((errand) => errand.person !== person.id);
    for (const each of data.places) {
      each.members = each.members.filter((member) => member.person !== person.id);
    }
    caller.setCookie("session", null);
    return undefined;
  }),

  security: act(async (data, _, caller) => {
    const { person, visit } = await present(data, caller);
    const visits = visitsOf(data, person.id);
    const changedAt = person.passwordChangedAt;
    return {
      protection: {
        password: changedAt === null ? {} : { changedAt: new Date(changedAt).toISOString() },
        passkeys: 0,
        secondStep: person.app === null ? null : "An app on your phone",
        recoveryCodes: person.codes ? 10 - person.codes.used.length : null,
        devices: visits.length,
        providers: [],
      },
      events: person.events,
      sessions: visits.map(({ id, device, app, kind, place, address, lastActiveAt }) => ({
        id,
        device,
        app,
        kind,
        address,
        ...(place && { place }),
        lastActiveAt: new Date(lastActiveAt).toISOString(),
        isCurrent: id === visit.id,
      })),
      passwordChangedAt: changedAt === null ? null : new Date(changedAt).toISOString(),
    };
  }),

  thatWasMe: act(async (data, input, caller) => {
    const now = await present(data, caller);
    // Whoever sits at a computer that was left open mustn't be able to quiet the warning about themselves.
    proven(now);
    const event = now.person.events.find(({ id }) => id === input.id);
    if (event) event.isOdd = false;
    return undefined;
  }),

  endSession: act(async (data, input, caller) => {
    const { person, visit } = await present(data, caller);
    const other = data.visits.find(
      ({ id, person: whose }) => id === input.id && whose === person.id,
    );
    if (other === visit)
      throw new Refused({ message: "This is the device in front of you. Sign out here." });
    if (other) other.isEnded = true;
    return undefined;
  }),

  endOtherSessions: act(async (data, input, caller) => {
    const { person, visit } = await present(data, caller);
    const others = visitsOf(data, person.id).filter((each) => each !== visit);
    for (const other of others) other.isEnded = true;
    const event = person.events.find(({ id }) => id === input.oddEvent);
    if (event) event.isOdd = false;
    return { signedOut: others.length };
  }),

  changePassword: act(async (data, input, caller) => {
    const { person, visit } = await present(data, caller);
    const limit = await counted(data, `prove ${person.id}`);
    if ((await markOf(String(input.current ?? "").slice(0, 1000))) !== person.mark) {
      limit.wrong();
      throw new Refused({ errors: { current: "That isn’t your password." } });
    }
    limit.right();
    person.mark = await markOf(checkNewPassword(input.password));
    person.passwordChangedAt = Date.now();
    visit.provenAt = Date.now();
    const others = visitsOf(data, person.id).filter((each) => each !== visit);
    if (input.signOutOthers) for (const other of others) other.isEnded = true;
    remember(person, "Password changed");
    tell(data, person, "password-changed");
    return { signedOut: input.signOutOthers ? others.length : 0 };
  }),

  startSecondStep: act(async (data, _, caller) => {
    const now = await present(data, caller);
    proven(now);
    const { person } = now;
    if (person.app !== null) throw new Refused({ message: "You have a second step already." });
    return { uri: await appUri(person.id, 2, person.email, site.name) };
  }),

  confirmSecondStep: act(async (data, input, caller) => {
    const now = await present(data, caller);
    proven(now);
    const { person } = now;
    if (person.app !== null) throw new Refused({ message: "You have a second step already." });
    const limit = await counted(data, `prove ${person.id}`);
    const typed = wordsIn(input.code, 20).replace(/\s/g, "");
    const at = Date.now();
    const shown = await Promise.all(
      [0, -30_000, 30_000].map((by) => appCodeOf(person.id, 2, at + by)),
    );
    if (!shown.includes(typed)) {
      limit.wrong();
      throw new Refused({ message: "That code isn’t right. Take the one that the app shows now." });
    }
    limit.right();
    person.app = 2;
    person.codes = { batch: (person.codes?.batch ?? 0) + 1, used: [] };
    remember(person, "Second step turned on");
    tell(data, person, "second-step-on");
    return { codes: await recoveryCodesOf(person.id, person.codes.batch) };
  }),

  endSecondStep: act(async (data, _, caller) => {
    const now = await present(data, caller);
    proven(now);
    const { person } = now;
    person.app = null;
    person.codes = null;
    remember(person, "Second step turned off");
    tell(data, person, "second-step-off");
    return undefined;
  }),

  makeRecoveryCodes: act(async (data, _, caller) => {
    const now = await present(data, caller);
    proven(now);
    const { person } = now;
    if (person.app === null) throw new Refused({ message: "Set up a second step first." });
    person.codes = { batch: (person.codes?.batch ?? 0) + 1, used: [] };
    remember(person, "New recovery codes made");
    tell(data, person, "recovery-codes");
    return { codes: await recoveryCodesOf(person.id, person.codes.batch) };
  }),
};
