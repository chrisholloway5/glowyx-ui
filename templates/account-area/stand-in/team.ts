import { inside } from "@/content/site";
import type { TeamService } from "@/lib/acts";
import type { Service } from "@/server/caller";
import { idIn, isSame, personAt, personIn, present, Refused, sparing, wordsIn } from "./common";
import type { Database, Place } from "./database";
import { act } from "./one-by-one";
import { markOf } from "./secrets";
import { checkNewPassword, inviteOf, letIn, newPerson } from "./sign-in";

const over = "This invitation doesn’t work any more.";

/** The invitation that this browser has opened, if it still lets somebody in. */
async function invitedBy(data: Database, id: string | null) {
  const place = data.places.find(({ invited }) => invited.some((each) => each.id === id));
  const invited = place?.invited.find((each) => each.id === id);
  if (!place || !invited || invited.isWithdrawn || invited.until <= Date.now()) {
    throw new Refused({ message: over });
  }
  return { place, invited };
}

function moveIn(data: Database, place: Place, person: string, role: string): void {
  for (const other of data.places) {
    other.members = other.members.filter((member) => member.person !== person);
  }
  place.members.push({ person, role, status: "active", lastActiveAt: Date.now() });
}

export const teamService: Service<TeamService> = {
  keys: act(async (data, _, caller) => {
    const { place, person, belonging } = await present(data, caller);
    return place.keys
      .filter((key) => belonging.role !== "guest" || key.for === person.id)
      .map(({ id, name, holder, since }) => ({
        id,
        name,
        holder: holder && (personIn(data, holder)?.profile.name ?? null),
        since,
      }));
  }),

  joinPlace: act(async (data, _, caller) => {
    const { place, invited } = await invitedBy(data, await idIn(caller, "link-invite"));
    const { person } = await present(data, { ...caller, as: null });
    if (!isSame(person.email, invited.email)) {
      throw new Refused({
        message: `This invitation is for ${invited.email}. Sign in with that address.`,
      });
    }
    moveIn(data, place, person.id, invited.role);
    place.invited = place.invited.filter((each) => each !== invited);
    caller.setCookie("link-invite", null);
    return { href: inside.keys.href };
  }),

  joinAsNew: act(async (data, input, caller) => {
    const { place, invited } = await invitedBy(data, await idIn(caller, "link-invite"));
    if (personAt(data, invited.email)) {
      throw new Refused({ message: "This address has an account. Sign in with it first." });
    }
    const name = wordsIn(input.name, 80);
    if (!name) throw new Refused({ errors: { name: "Enter your name." } });
    const mark = await markOf(checkNewPassword(input.password));
    // Whoever has the link reads the mail of that address, so it is confirmed.
    const person = newPerson(data, name, invited.email, mark);
    moveIn(data, place, person.id, invited.role);
    place.invited = place.invited.filter((each) => each !== invited);
    caller.setCookie("link-invite", null);
    await letIn(data, caller, person, { knows: true });
    return { href: inside.keys.href };
  }),

  askInviter: act(async (data, _, caller) => {
    const id = await idIn(caller, "link-invite");
    const link = id && (await inviteOf(data, caller, id));
    if (!link || "dead" in link) throw new Refused({ message: over });
    await sparing(data, `invite ${id}`);
    return undefined;
  }),
};
