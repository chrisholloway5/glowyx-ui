import type { Member, Role } from "./account-data.js";

/**
 * Who may change, remove or invite whom, for the pages of an app on which people look after a team.
 * Without such rules the last owner steps down and nobody can pay the bill, or an admin makes
 * themselves an owner:
 *
 * - There is always one active owner. One who is invited or suspended doesn't count.
 * - Nobody gives a role above their own, and nobody changes somebody who has one.
 * - Nobody changes their own role, as one can't take that back. Leaving is allowed.
 * - Whoever is kept in a directory elsewhere is changed there.
 *
 * They make a page honest: it can say why something isn't possible before anybody tries. They protect
 * nothing. The server has to ask the same questions again.
 *
 * @example
 * const words: Record<RoleChangeReason, string> = { "last-owner": "Make somebody else an owner first.", … };
 * const answer = canChangeRole(me, member, "editor", members, roles);
 * return answer.allowed ? <RoleSelect options={rolesFor(me, roles)} /> : <p>{words[answer.reason]}</p>;
 */

/**
 * The rank from which on people invite, change and remove others: that of Admin in `sampleRoles`. Put
 * your own here when your roles have other ranks.
 */
export const managingRank = 3;

/** What the rules look at. A `Member` is one, and so is whatever your server sends with these fields. */
export interface RuledMember extends Pick<Member, "id" | "role" | "status"> {
  /** Whether a directory outside of the app keeps them, such as the company's list of its people. */
  managed?: boolean | undefined;
}

type RuledRole = Pick<Role, "id" | "rank">;

/** Yes, or no and why. The page has the words for each reason. */
export type MemberRuleAnswer<Reason extends string> =
  { allowed: true } | { allowed: false; reason: Reason };

/**
 * `"no-right"`: who asks looks after nobody. `"managed"`: a directory keeps the person. `"higher-rank"`:
 * the person, or the role, is above who asks. `"last-owner"`: nobody would own the workspace.
 * `"self"`: it is their own role.
 */
export type RoleChangeReason = "no-right" | "managed" | "higher-rank" | "last-owner" | "self";

/** The same, but for `"self"`: whoever removes themselves leaves, and may. */
export type RemovalReason = Exclude<RoleChangeReason, "self">;

/** `"no-seats"`: more people than are paid for. */
export type InvitationReason = "no-right" | "higher-rank" | "no-seats";

export interface SeatCount {
  /** How many people there may be. Left out or `null` when nobody counts. */
  seats?: number | null | undefined;
  /** How many there are. */
  used: number;
  /** How many are invited at once. Default 1. */
  count?: number | undefined;
}

const yes = { allowed: true } as const;
const no = <Reason extends string>(reason: Reason) => ({ allowed: false, reason }) as const;

const rankOf = (id: string, roles: readonly RuledRole[]) =>
  roles.find((role) => role.id === id)?.rank;

/** A role that is gone is worth nothing to whoever has it. */
const rankOfMember = (member: RuledMember, roles: readonly RuledRole[]) =>
  rankOf(member.role, roles) ?? 0;

const manages = (actor: RuledMember, roles: readonly RuledRole[]) =>
  actor.status === "active" && rankOfMember(actor, roles) >= managingRank;

/** An unknown role isn't given to anybody. */
const isAbove = (role: string, actor: RuledMember, roles: readonly RuledRole[]) =>
  (rankOf(role, roles) ?? Infinity) > rankOfMember(actor, roles);

const highestOf = (roles: readonly RuledRole[]) => Math.max(...roles.map(({ rank }) => rank));

/** Whether nobody else owns the workspace. The highest rank is the owners'. */
function isLastOwner(
  target: RuledMember,
  members: readonly RuledMember[],
  roles: readonly RuledRole[],
): boolean {
  const highest = highestOf(roles);
  const owns = (member: RuledMember) =>
    member.status === "active" && rankOf(member.role, roles) === highest;
  return owns(target) && !members.some((member) => member.id !== target.id && owns(member));
}

/**
 * Whether `actor`, who is signed in, may give `target` the role with this id. `members` are all of them,
 * or at least all owners: from the first page of a long list, nobody can tell who the last one is.
 */
export function canChangeRole(
  actor: RuledMember,
  target: RuledMember,
  role: string,
  members: readonly RuledMember[],
  roles: readonly RuledRole[],
): MemberRuleAnswer<RoleChangeReason> {
  if (!manages(actor, roles)) return no("no-right");
  if (target.managed) return no("managed");
  if (rankOfMember(target, roles) > rankOfMember(actor, roles)) return no("higher-rank");
  const stepsDown = rankOf(role, roles) !== highestOf(roles);
  if (stepsDown && isLastOwner(target, members, roles)) return no("last-owner");
  if (target.id === actor.id) return no("self");
  return isAbove(role, actor, roles) ? no("higher-rank") : yes;
}

/**
 * Whether `actor` may take `target` out of the workspace, or leave it when they are the same. Ask it as
 * well before somebody is suspended: that leaves the same gap.
 */
export function canRemove(
  actor: RuledMember,
  target: RuledMember,
  members: readonly RuledMember[],
  roles: readonly RuledRole[],
): MemberRuleAnswer<RemovalReason> {
  const leaves = target.id === actor.id;
  if (!leaves && !manages(actor, roles)) return no("no-right");
  if (target.managed) return no("managed");
  if (rankOfMember(target, roles) > rankOfMember(actor, roles)) return no("higher-rank");
  return isLastOwner(target, members, roles) ? no("last-owner") : yes;
}

/** Whether `actor` may invite somebody, or `count` people, to have the role with this id. */
export function canInvite(
  actor: RuledMember,
  role: string,
  roles: readonly RuledRole[],
  { seats, used, count = 1 }: SeatCount = { used: 0 },
): MemberRuleAnswer<InvitationReason> {
  if (!manages(actor, roles)) return no("no-right");
  if (isAbove(role, actor, roles)) return no("higher-rank");
  return seats != null && used + count > seats ? no("no-seats") : yes;
}

/** The roles that `actor` may give to others, in the order they come in. None when that is not theirs to do. */
export function rolesFor<Given extends RuledRole>(
  actor: RuledMember,
  roles: readonly Given[],
): Given[] {
  return manages(actor, roles) ? roles.filter(({ id }) => !isAbove(id, actor, roles)) : [];
}
