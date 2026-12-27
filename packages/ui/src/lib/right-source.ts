/** Where a right comes from. The pieces about rights all say it, so it is one type. */
export interface RightSource {
  kind: "own" | "role" | "group" | "above" | "rule";
  label: string;
  /** Where it can be changed. */
  href?: string | undefined;
}

/** What is chosen for one right of one role. A missing one is "inherit". */
export type RightState = "allow" | "own" | "deny" | "inherit";

export interface RightsRole {
  id: string;
  label: string;
  detail?: string | undefined;
  /** The id of the role that it takes from. */
  above?: string | undefined;
  /** Why this role can't be changed. */
  fixed?: string | undefined;
}

export interface RightsItem {
  id: string;
  label: string;
  hint?: string | undefined;
  /** What can be chosen. An empty list: not possible. Default allow, deny and inherit. */
  states?: readonly RightState[] | undefined;
  /** The ids of rights that are switched on with this one. */
  needs?: readonly string[] | undefined;
}

export interface RightsGroup {
  id: string;
  label: string;
  rights: readonly RightsItem[];
}

/** By role, then by right. */
export type RightsValue = Readonly<Record<string, Readonly<Record<string, RightState>>>>;

export interface EffectiveRight {
  state: "allow" | "own" | "deny";
  source: RightSource;
}

/** What one role has of one right: its own choice, else that of the nearest role above that has one. */
export function effectiveRight(
  roles: ReadonlyMap<string, RightsRole>,
  roleId: string,
  rightId: string,
  value: RightsValue,
  notGiven = "Not given",
): EffectiveRight {
  const seen = new Set<string>();
  let role = roles.get(roleId);
  // A circle ends where it began.
  while (role && !seen.has(role.id)) {
    seen.add(role.id);
    const chosen = value[role.id]?.[rightId];
    if (chosen && chosen !== "inherit") {
      const kind = role.id === roleId ? "own" : "role";
      return { state: chosen, source: { kind, label: role.label } };
    }
    role = role.above === undefined ? undefined : roles.get(role.above);
  }
  return { state: "deny", source: { kind: "rule", label: notGiven } };
}

/**
 * What each role has of each right. Only for showing: the server has to work it out for itself.
 * `notGiven` is the label of the source where no role says anything, for another language.
 */
export function effectiveRights(
  roles: readonly RightsRole[],
  groups: readonly RightsGroup[],
  value: RightsValue,
  notGiven?: string,
): Record<string, Record<string, EffectiveRight>> {
  const byId = new Map(roles.map((role) => [role.id, role]));
  const rights = groups.flatMap((group) => group.rights);
  return Object.fromEntries(
    roles.map((role) => [
      role.id,
      Object.fromEntries(
        rights.map((right) => [right.id, effectiveRight(byId, role.id, right.id, value, notGiven)]),
      ),
    ]),
  );
}
