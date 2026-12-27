import { cn } from "cn";
import {
  type EffectiveRight,
  effectiveRight,
  type Right,
  type RightState,
  type RightsGroup,
  type RightsRole,
  type RightsValue,
} from "./right-source.js";

export interface RightsTableLabels {
  table: string;
  right: string;
  role: string;
  search: string;
  onlyChanged: string;
  unsaved: (count: number) => string;
  nothingFound: string;
  nothingChanged: string;
  /** The choices, in the cells and in the menu. */
  allow: string;
  own: string;
  deny: string;
  inherit: string;
  notPossible: string;
  /** The whole name of a cell. */
  cell: (role: string, right: string, state: RightState, from: string | null) => string;
  from: (role: string) => string;
  changed: string;
  also: (rights: string) => string;
}

const inName: Record<RightState, string> = {
  allow: "allowed",
  own: "own only",
  deny: "denied",
  inherit: "from above",
};

export const rightsTableLabels: RightsTableLabels = {
  table: "Rights",
  right: "Right",
  role: "Role",
  search: "Search rights",
  onlyChanged: "Show only what changed",
  unsaved: (count) => `${count} ${count === 1 ? "change" : "changes"} not saved`,
  nothingFound: "No right fits",
  nothingChanged: "Nothing has changed",
  allow: "Allowed",
  own: "Own only",
  deny: "Denied",
  inherit: "From above",
  notPossible: "Not possible",
  cell: (role, right, state, from) =>
    `${role}, ${right}: ${inName[state]}${from === null ? "" : `, from ${from}`}`,
  from: (role) => `from ${role}`,
  changed: "not saved yet",
  also: (rights) => `Also on: ${rights}`,
};

export interface RightsTableChange {
  role: string;
  right: string;
  state: RightState;
  /** The rights that were switched on with it. */
  also: string[];
}

const order: readonly RightState[] = ["allow", "own", "deny", "inherit"];
const usual: readonly RightState[] = ["allow", "deny", "inherit"];

/** What can be chosen for a role: without a role above there is nothing to take. */
export const choicesOf = (right: Right, role: RightsRole) =>
  order.filter(
    (state) =>
      (right.states ?? usual).includes(state) && (state !== "inherit" || role.above !== undefined),
  );

export const chosenIn = (value: RightsValue, role: RightsRole, right: string): RightState => {
  const chosen = value[role.id]?.[right] ?? "inherit";
  return chosen === "inherit" && role.above === undefined ? "deny" : chosen;
};

/** The value after a choice, and the rights that it switched on with it. */
export function chooseRight(
  roles: ReadonlyMap<string, RightsRole>,
  rights: ReadonlyMap<string, Right>,
  value: RightsValue,
  role: RightsRole,
  right: Right,
  state: RightState,
): { next: RightsValue; also: string[] } {
  const set: Record<string, RightState> = { ...value[role.id], [right.id]: state };
  const next = { ...value, [role.id]: set };
  const also: string[] = [];
  if (state === "allow" || state === "own") {
    const queue = [...(right.needs ?? [])];
    const seen = new Set([right.id]);
    for (const needed of queue) {
      const other = rights.get(needed);
      if (!other || seen.has(needed)) continue;
      seen.add(needed);
      queue.push(...(other.needs ?? []));
      if (effectiveRight(roles, role.id, needed, next).state !== "deny") continue;
      const can = choicesOf(other, role);
      const given = can.includes(state) ? state : can.includes("allow") ? "allow" : null;
      if (!given) continue;
      set[needed] = given;
      also.push(needed);
    }
  }
  return { next, also };
}

/** The groups with the rights that the search and the filter leave, and no empty ones. */
export function shownRights(
  groups: readonly RightsGroup[],
  query: string,
  only: ReadonlySet<string> | null,
): RightsGroup[] {
  const needle = query.trim().toLocaleLowerCase();
  return groups
    .map((group) => ({
      ...group,
      rights: group.rights.filter(
        (right) =>
          right.label.toLocaleLowerCase().includes(needle) && (!only || only.has(right.id)),
      ),
    }))
    .filter((group) => group.rights.length > 0);
}

/** The cells that differ from what is stored: how many, and in which rights. */
export function changesOf(
  roles: readonly RightsRole[],
  rights: ReadonlyMap<string, Right>,
  value: RightsValue,
  saved: RightsValue | undefined,
): { count: number; rights: Set<string> } {
  const changed = { count: 0, rights: new Set<string>() };
  if (!saved) return changed;
  for (const role of roles) {
    for (const right of rights.keys()) {
      if (chosenIn(value, role, right) === chosenIn(saved, role, right)) continue;
      changed.count += 1;
      changed.rights.add(right);
    }
  }
  return changed;
}

export interface CellData {
  chosen: RightState;
  got: EffectiveRight;
  changed: boolean;
}

/** What one row shows, column by column. */
export const cellsOf = (
  roles: ReadonlyMap<string, RightsRole>,
  columns: readonly RightsRole[],
  right: string,
  value: RightsValue,
  saved: RightsValue | undefined,
): CellData[] =>
  columns.map((role) => ({
    chosen: chosenIn(value, role, right),
    got: effectiveRight(roles, role.id, right, value),
    changed: saved !== undefined && chosenIn(value, role, right) !== chosenIn(saved, role, right),
  }));

/** The role that a right comes from, when it isn't the role itself. */
export const fromOf = (got: EffectiveRight) =>
  got.source.kind === "role" ? got.source.label : null;

export const namesOf = (rights: ReadonlyMap<string, Right>, ids: readonly string[] = []) =>
  ids
    .map((id) => rights.get(id)?.label)
    .filter(Boolean)
    .join(", ");

/** What a press gives: the choice after the one that stands there. */
export function nextState(value: RightsValue, role: RightsRole, right: Right) {
  const choices = choicesOf(right, role);
  return choices[(choices.indexOf(chosenIn(value, role, right.id)) + 1) % choices.length];
}

/** What is said after a choice. */
export function said(
  words: RightsTableLabels,
  rights: ReadonlyMap<string, Right>,
  role: RightsRole,
  right: Right,
  got: EffectiveRight,
  also: readonly string[],
) {
  const cell = words.cell(role.label, right.label, got.state, fromOf(got));
  return also.length > 0 ? `${cell}. ${words.also(namesOf(rights, also))}` : cell;
}

/** The look of the button of a cell. */
export const cellClasses = (inherited: boolean, changed: boolean, still: boolean, dim: boolean) =>
  cn(
    "relative inline-flex min-h-8 w-full min-w-8 flex-col items-center justify-center rounded-md border border-transparent px-1 py-0.5 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
    inherited && "text-muted-foreground",
    changed && "border-primary border-dashed",
    still ? "cursor-default" : "cursor-(--glowyx-cursor-action,pointer) hover:bg-muted",
    dim && "opacity-50",
  );

/**
 * A held key is one press. Says whether the key asks for the menu: not every browser makes that of
 * Shift and F10 by itself.
 */
export const menuKey = (event: {
  key: string;
  shiftKey: boolean;
  repeat: boolean;
  preventDefault: () => void;
}) => {
  const asks = event.key === "ContextMenu" || (event.shiftKey && event.key === "F10");
  if (asks || event.repeat) event.preventDefault();
  return asks;
};

/** Whether the menu of a cell still has something to choose for. */
export function canAsk(
  menu: { role: RightsRole; right: Right },
  roles: readonly RightsRole[],
  groups: readonly RightsGroup[],
  off: boolean,
): boolean {
  const role = roles.find((each) => each.id === menu.role.id);
  return (
    !off &&
    !!role &&
    role.fixed === undefined &&
    groups.some((group) => group.rights.some((right) => right.id === menu.right.id))
  );
}

/** What a choice gives: the new value, what to tell the app, and what to say. */
export function picked(
  words: RightsTableLabels,
  roles: ReadonlyMap<string, RightsRole>,
  rights: ReadonlyMap<string, Right>,
  value: RightsValue,
  role: RightsRole,
  right: Right,
  state: RightState,
): [RightsValue, RightsTableChange, string] {
  const { next, also } = chooseRight(roles, rights, value, role, right, state);
  const got = effectiveRight(roles, role.id, right.id, next);
  const change = { role: role.id, right: right.id, state, also };
  return [next, change, said(words, rights, role, right, got, also)];
}

/** The roles and the rights by their ids. */
export const mapsOf = (roles: readonly RightsRole[], groups: readonly RightsGroup[]) =>
  [
    new Map(roles.map((role) => [role.id, role])),
    new Map(groups.flatMap((group) => group.rights).map((right) => [right.id, right])),
  ] as const;

/** The cell that opened the menu, else the one that Tab reaches. */
export const backTo = (cell: HTMLElement | null, root: HTMLElement | null) =>
  cell?.isConnected ? cell : root?.querySelector<HTMLElement>("[data-active] button");
