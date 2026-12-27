import type { Member } from "@/components/settings-members/settings-members-data";
import {
  isRaised,
  owns,
  type Reason,
  rolesFor,
  whyNoRemoval,
  whyNoRole,
} from "@/components/settings-members/settings-members-rules";
import { mostPeople, planOf } from "@/content/plans";
import { inside } from "@/content/site";
import type { TeamService } from "@/lib/acts";
import { roleOf, roles } from "@/lib/rights";
import { may } from "./billing";
import {
  idIn,
  isSame,
  numberFor,
  type Present,
  personAt,
  personIn,
  present,
  presentIn,
  proven,
  Refused,
  sparing,
  wordsIn,
} from "./common";
import type { Belonging, Database, Invited, Place } from "./database";
import { served } from "./one-by-one";
import { isFull, isLastOwner, newPlace } from "./places";
import { post } from "./post";
import { DAY } from "./sample";
import { markOf } from "./secrets";
import { checkNewPassword, inviteOf, letIn, newPerson } from "./sign-in";

const over = "This invitation doesn’t work any more.";
const INVITATION = 7 * DAY;

/** The invitation that this browser has opened, if it still lets somebody in. */
async function invitedBy(data: Database, id: string | null) {
  const place = data.places.find(({ invited }) => invited.some((each) => each.id === id));
  const invited = place?.invited.find((each) => each.id === id);
  if (!place || !invited || invited.isWithdrawn || invited.until <= Date.now()) {
    throw new Refused({ message: over });
  }
  if (isFull(place)) throw new Refused({ message: `There is no room in ${place.name} now.` });
  return { place, invited };
}

function moveIn(data: Database, place: Place, person: string, invited: Invited): void {
  for (const other of data.places) {
    other.members = other.members.filter((member) => member.person !== person);
  }
  const { role } = invited;
  place.members.push({ person, role, status: "active", lastActiveAt: Date.now() });
  place.invited = place.invited.filter((each) => each !== invited);
  // One more is paid for from the next payment on. Nothing is charged because somebody came.
  const { plan } = place;
  plan.seats = Math.max(plan.seats, place.members.length);
  // Also when somebody had chosen fewer from then on.
  if (plan.coming) plan.coming.seats = Math.max(plan.coming.seats, place.members.length);
}

const memberOf = (data: Database, { keys }: Place, belonging: Belonging): Member => {
  const { person: id, role, status, lastActiveAt } = belonging;
  const person = personIn(data, id);
  return {
    id,
    name: person?.profile.name ?? "",
    email: person?.email ?? "",
    ...(person?.profile.picture && { image: person.profile.picture }),
    role,
    status,
    ...(lastActiveAt !== null && { lastActiveAt: new Date(lastActiveAt).toISOString() }),
    twoFactor: person?.app != null,
    plans: keys.filter(({ holder }) => holder === id).length,
  };
};

/** By which the rules say who may change whom, at this moment. */
function lookOf(data: Database, { place, person }: Present) {
  const members = place.members.map((each) => memberOf(data, place, each));
  return {
    me: members.find(({ id }) => id === person.id),
    owners: members.filter((each) => owns(each, roles)).length,
    roles,
  };
}

const reasons: Record<Reason, string> = {
  "no-right": "You may not do that.",
  kept: "Somebody else looks after this account.",
  above: "Their role is above yours.",
  "last-owner": "They are the only owner. Make somebody else an owner first.",
  own: "Nobody changes their own role.",
};

/** Does one thing with each of them, asking the rules anew each time: the last owner goes last. */
function withEach(
  data: Database,
  here: Present,
  ids: readonly string[],
  whyNot: typeof whyNoRole,
  run: (belonging: Belonging) => void,
) {
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > mostPeople) {
    throw new Refused({ message: "Choose somebody first." });
  }
  const refused: Record<string, string> = {};
  for (const id of new Set(ids)) {
    const belonging = here.place.members.find(({ person }) => person === id);
    if (!belonging) {
      refused[String(id)] = "They aren’t in the place any more.";
      continue;
    }
    const reason = whyNot(memberOf(data, here.place, belonging), lookOf(data, here));
    if (reason) refused[id] = reasons[reason];
    else run(belonging);
  }
  return { refused };
}

/** Whoever isn't in the place any more, or is paused, is out at once, on every device. */
function throwOut(data: Database, person: string): void {
  for (const visit of data.visits) if (visit.person === person) visit.isEnded = true;
}

/** Everybody has a place, if only one of their own. */
function giveOwnPlace(data: Database, person: string, name: string): void {
  data.places.push(newPlace(numberFor(data, "p"), `${name}’s place`, person));
}

const dayIn = (at: number) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(at);

function sendInvitation(data: Database, place: Place, invited: Invited, note = ""): void {
  invited.until = Date.now() + INVITATION;
  const facts = {
    by: personIn(data, invited.by)?.profile.name ?? "",
    place: place.name,
    role: roleOf(invited.role)?.name ?? "",
    day: dayIn(invited.until),
    ...(note && { note }),
  };
  post(data, { kind: "invitation", to: invited.email, errand: invited.id, facts });
}

/**
 * Whether a stranger may get one more mail with words of somebody's own in it. Taking an invitation back and sending it
 * again would else fill any letterbox, in your name.
 */
const mayWriteTo = (data: Database, address: string) =>
  sparing(data, `invite ${address}`).then(
    () => true,
    () => false,
  );

/** For whoever hasn't come yet. Nobody is made an owner by a mail: another owner does that once they are in. */
function guestRoleIn(data: Database, here: Present, value: unknown): string {
  const role = roleIn(data, here, value);
  if (role === "owner") {
    throw new Refused({ message: "Invite them first, and make them an owner once they are in." });
  }
  return role;
}

/** A role that whoever asks may give to others. */
function roleIn(data: Database, here: Present, value: unknown): string {
  const role = wordsIn(value, 40);
  if (!rolesFor(lookOf(data, here)).some(({ id }) => id === role)) {
    throw new Refused({ message: "You can’t give this role to anybody." });
  }
  return role;
}

export const teamService = served<TeamService>({
  keys: async (data, _, caller) => {
    const { place, person, belonging } = await present(data, caller);
    return place.keys
      .filter((key) => belonging.role !== "guest" || key.for === person.id)
      .map(({ id, name, holder, since }) => ({
        id,
        name,
        holder: holder && (personIn(data, holder)?.profile.name ?? null),
        since,
      }));
  },

  joinPlace: async (data, _, caller) => {
    const { place, invited } = await invitedBy(data, await idIn(caller, "link-invite"));
    const { person, place: before } = await present(data, { ...caller, as: null });
    if (!isSame(person.email, invited.email)) {
      throw new Refused({
        message: `This invitation is for ${invited.email}. Sign in with that address.`,
      });
    }
    // They may have made this address theirs since. Another role is given by whoever may give it.
    if (before === place) throw new Refused({ message: `You are in ${place.name} already.` });
    if (before.members.length > 1 && isLastOwner(data, person.id)) {
      throw new Refused({
        message: `You are the only owner of ${before.name}. Make somebody else an owner there first.`,
      });
    }
    // One that was ended costs nothing more, and nobody should have to wait for its last day.
    const isPaidOn = !["free", "ending"].includes(before.plan.status);
    if (before.members.length === 1 && isPaidOn) {
      throw new Refused({
        message: `${before.name} still has a plan that is paid. End it before you leave.`,
      });
    }
    moveIn(data, place, person.id, invited);
    caller.setCookie("link-invite", null);
    return { href: inside.keys.href };
  },

  joinAsNew: async (data, input, caller) => {
    const { place, invited } = await invitedBy(data, await idIn(caller, "link-invite"));
    if (personAt(data, invited.email)) {
      throw new Refused({ message: "This address has an account. Sign in with it first." });
    }
    const name = wordsIn(input.name, 80);
    if (!name) throw new Refused({ errors: { name: "Enter your name." } });
    const mark = await markOf(checkNewPassword(input.password));
    // Whoever has the link reads the mail of that address, so it is confirmed.
    const person = newPerson(data, name, invited.email, mark);
    moveIn(data, place, person.id, invited);
    caller.setCookie("link-invite", null);
    await letIn(data, caller, person, { knows: true });
    return { href: inside.keys.href };
  },

  askInviter: async (data, input, caller) => {
    const id = await idIn(caller, "link-invite");
    const link = id && (await inviteOf(data, caller, id));
    if (!id || !link || "dead" in link) throw new Refused({ message: over });
    await sparing(data, `invite ${id}`);
    const place = data.places.find(({ invited }) => invited.some((each) => each.id === id));
    if (!place) throw new Refused({ message: over });
    const here = await presentIn(data, caller);
    const email = input.for === "current" && here ? here.person.email : link.email;
    const note = {
      again: "The invitation had run out.",
      current: `Was invited as ${link.email}, and uses another address.`,
      room: "There was no room.",
    }[input.for];
    if (!note) throw new Refused({ message: over });
    if (!place.asking.some((each) => isSame(each.email, email))) {
      const name = personAt(data, email)?.profile.name ?? email;
      place.asking.push({ id: numberFor(data, "a"), name, email, at: Date.now(), note });
    }
    return undefined;
  },

  team: async (data, _, caller) => {
    const here = await present(data, caller);
    const { place, belonging } = here;
    const manages = roleOf(belonging.role)?.rights.includes("manage");
    const isGuest = belonging.role === "guest";
    const { plan, period, seats } = place.plan;
    return {
      name: place.name,
      seats: isGuest ? null : Math.max(seats, plan === "cottage" ? (planOf(plan)?.most ?? 0) : 0),
      seatPrice: planOf(plan)?.prices[period] ?? "0.00",
      // A guest sees who looks after the place, and nobody else.
      members: place.members
        .filter(({ person, role }) => !isGuest || role === "owner" || person === here.person.id)
        .map((each) => {
          const member = memberOf(data, place, each);
          if (manages) return member;
          // Who has no second step is a hint for thieves, so only those hear it who can do something about it.
          const { twoFactor: _, ...told } = member;
          return told;
        }),
      invitations: manages
        ? place.invited
            .filter(({ isWithdrawn }) => !isWithdrawn)
            .map(({ id, email, role, by, until }) => ({
              id,
              email,
              role,
              invitedBy: personIn(data, by)?.profile.name ?? "",
              expiresAt: new Date(until).toISOString(),
            }))
        : null,
      requests: manages
        ? place.asking.map(({ id, name, email, at, note }) => ({
            id,
            name,
            email,
            askedAt: new Date(at).toISOString(),
            note,
          }))
        : [],
    };
  },

  setRole: async (data, input, caller) => {
    const here = await present(data, caller);
    may(here, "manage", data);
    const role = roleIn(data, here, input.role);
    // Whoever may change others can take the place away from its owner, so it isn't given by an open window.
    const isMore = here.place.members.some(
      (each) => input.ids?.includes(each.person) && isRaised(each.role, role, roles),
    );
    if (isMore) proven(here);
    return withEach(data, here, input.ids, whyNoRole, (belonging) => {
      belonging.role = role;
    });
  },

  suspend: async (data, input, caller) => {
    const here = await present(data, caller);
    may(here, "manage", data);
    return withEach(data, here, input.ids, whyNoRole, (belonging) => {
      belonging.status = input.isSuspended === true ? "suspended" : "active";
      if (input.isSuspended) throwOut(data, belonging.person);
    });
  },

  removeMembers: async (data, input, caller) => {
    const here = await present(data, caller);
    may(here, "manage", data);
    proven(here);
    return withEach(data, here, input.ids, whyNoRole, ({ person }) => remove(data, here, person));
  },

  leavePlace: async (data, _, caller) => {
    const here = await present(data, caller);
    const { place, person } = here;
    if (place.members.length === 1) {
      throw new Refused({ message: "You are alone here. Close your account to end the place." });
    }
    const me = lookOf(data, here).me;
    const reason = me && whyNoRemoval(me, lookOf(data, here));
    if (reason) {
      const message = "You are the only owner. Make somebody else an owner first.";
      throw new Refused({ message: reason === "last-owner" ? message : reasons[reason] });
    }
    proven(here);
    remove(data, here, person.id, false);
    return undefined;
  },

  invite: async (data, input, caller) => {
    const here = await present(data, caller);
    may(here, "manage", data);
    const { place, person } = here;
    const role = guestRoleIn(data, here, input.role);
    if (isRaised("", role, roles)) proven(here);
    const note = wordsIn(input.note, 500);
    const addresses = Array.isArray(input.addresses) ? input.addresses.slice(0, 100) : [];
    const refused: Record<string, string> = {};
    for (const each of addresses) {
      const address = wordsIn(each, 254);
      const { invited, members } = place;
      const open = invited.filter(({ isWithdrawn, until }) => !isWithdrawn && until > Date.now());
      const isIn = members.some(({ person: id }) =>
        isSame(personIn(data, id)?.email ?? "", address),
      );
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address))
        refused[address] = "This isn’t a whole address";
      else if (isIn) refused[address] = "Is in the place already";
      else if (open.some(({ email }) => isSame(email, address))) {
        refused[address] = "Has been invited already";
      } else if (members.length + open.length >= (planOf(place.plan.plan)?.most ?? 0)) {
        refused[address] = "There is no more room in this plan";
      } else if (!(await mayWriteTo(data, address))) {
        refused[address] = "Has had enough mails for now. Try again in an hour";
      } else {
        const next = { id: numberFor(data, "i"), email: address, role, by: person.id, until: 0 };
        place.invited = [...invited.filter(({ email }) => !isSame(email, address)), next];
        sendInvitation(data, place, next, note);
      }
    }
    return { refused };
  },

  sendInvitationAgain: async (data, input, caller) => {
    const here = await present(data, caller);
    may(here, "manage", data);
    const invited = here.place.invited.find(({ id }) => id === input.id);
    if (!invited || invited.isWithdrawn) throw new Refused({ message: "It was withdrawn." });
    await sparing(data, `invite again ${invited.id}`);
    sendInvitation(data, here.place, invited);
    return { expiresAt: new Date(invited.until).toISOString() };
  },

  withdrawInvitation: async (data, input, caller) => {
    const here = await present(data, caller);
    may(here, "manage", data);
    const invited = here.place.invited.find(({ id }) => id === input.id);
    // Whoever opens the mail later reads that it was withdrawn, so it isn't thrown away.
    if (invited) invited.isWithdrawn = true;
    return undefined;
  },

  answerRequest: async (data, input, caller) => {
    const here = await present(data, caller);
    may(here, "manage", data);
    const { place, person } = here;
    const asking = place.asking.find(({ id }) => id === input.id);
    if (!asking) throw new Refused({ message: "Somebody else has answered already." });
    if (input.role === null) {
      place.asking = place.asking.filter((each) => each !== asking);
      return null;
    }
    const role = guestRoleIn(data, here, input.role);
    if (isRaised("", role, roles)) proven(here);
    if (isFull(place)) throw new Refused({ message: "There is no more room in this plan." });
    place.asking = place.asking.filter((each) => each !== asking);
    const { email } = asking;
    const next = { id: numberFor(data, "i"), email, role, by: person.id, until: 0 };
    place.invited = [...place.invited.filter((each) => !isSame(each.email, email)), next];
    sendInvitation(data, place, next);
    return { expiresAt: new Date(next.until).toISOString() };
  },
});

/** Their keys go back to the board, and they to a place of their own. */
function remove(data: Database, { place }: Present, id: string, isThrownOut = true): void {
  place.members = place.members.filter(({ person }) => person !== id);
  for (const key of place.keys) {
    if (key.holder === id) {
      key.holder = null;
      key.since = null;
    }
  }
  if (isThrownOut) throwOut(data, id);
  giveOwnPlace(data, id, personIn(data, id)?.profile.nickname ?? "");
}
