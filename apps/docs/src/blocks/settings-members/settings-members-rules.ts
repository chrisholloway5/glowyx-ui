import type { Member, MemberRole } from "./settings-members-data";

// Who may change whom. They make the page honest: it says why something isn't possible before anybody
// tries. They protect nothing, so your server has to ask the same questions again.

/** From this rank on people change others: that of Admin. */
export const managingRank = 3;

/**
 * `"no-right"`: who asks looks after nobody. `"kept"`: a directory keeps the person. `"above"`: they have a
 * role above that of who asks. `"last-owner"`: nobody would own the workspace. `"own"`: it is their own role,
 * which nobody could take back.
 */
export type Reason = "no-right" | "kept" | "above" | "last-owner" | "own";

interface Look {
  me: Member | undefined;
  /** How many own the workspace: active people with the highest role. */
  owners: number;
  roles: readonly MemberRole[];
}

/** An unknown role is worth nothing to whoever has it. */
const rankOf = (id: string | undefined, roles: readonly MemberRole[]) =>
  roles.find((role) => role.id === id)?.rank ?? 0;

export const manages = ({ me, roles }: Omit<Look, "owners">) =>
  me?.status === "active" && rankOf(me.role, roles) >= managingRank;

/** A suspended owner can do nothing, so they don't count as one. */
export const owns = ({ role, status }: Member, roles: readonly MemberRole[]) =>
  status === "active" && rankOf(role, roles) === Math.max(...roles.map(({ rank }) => rank));

/** There is always one owner. */
const isLastOwner = (person: Member, { owners, roles }: Look) => owners <= 1 && owns(person, roles);

/** Why who looks can't give this person another role, or `null`. */
export function whyNoRole(person: Member, look: Look): Reason | null {
  if (!manages(look)) return "no-right";
  if (person.keptBy) return "kept";
  if (isLastOwner(person, look)) return "last-owner";
  if (person.id === look.me?.id) return "own";
  return rankOf(person.role, look.roles) > rankOf(look.me?.role, look.roles) ? "above" : null;
}

/** Why who looks can't remove or suspend this person, or `null`. For themselves: why they can't leave. */
export function whyNoRemoval(person: Member, look: Look): Reason | null {
  const reason = person.id === look.me?.id ? "own" : whyNoRole(person, look);
  if (reason !== "own") return reason;
  if (person.keptBy) return "kept";
  return isLastOwner(person, look) ? "last-owner" : null;
}

/** The roles that who looks may give to others: none above their own. */
export const rolesFor = ({ me, roles }: Omit<Look, "owners">): readonly MemberRole[] =>
  manages({ me, roles }) ? roles.filter(({ rank }) => rank <= rankOf(me?.role, roles)) : [];

/** Whether a new role lets somebody change others who couldn't before, or makes them an owner. */
export function isRaised(from: string, to: string, roles: readonly MemberRole[]): boolean {
  const next = rankOf(to, roles);
  return next >= managingRank && next > rankOf(from, roles);
}
