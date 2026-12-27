import { cn } from "cn";
import {
  type EffectiveRight,
  effectiveRight,
  type RightState,
  type RightsGroup,
  type RightsItem,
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
  /** No role above says anything either. */
  notGiven: string;
  changed: string;
  also: (rights: readonly string[]) => string;
  /** A role to choose on a narrow box, with the number of its changes. */
  roleChanged: (role: string, count: number) => string;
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
  unsaved: (count) =>
    `${count.toLocaleString("en-US")} ${count === 1 ? "change" : "changes"} not saved`,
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
  notGiven: "not given",
  changed: "not saved yet",
  also: (rights) => `Also on: ${rights.join(", ")}`,
  roleChanged: (role, count) => `${role} (${count} not saved)`,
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
export const choicesOf = (right: RightsItem, role: RightsRole) =>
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
  rights: ReadonlyMap<string, RightsItem>,
  value: RightsValue,
  role: RightsRole,
  right: RightsItem,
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

/** The cells that differ from what is stored: how many, in which rights, and how many of each role. */
export function changesOf(
  roles: readonly RightsRole[],
  rights: ReadonlyMap<string, RightsItem>,
  value: RightsValue,
  saved: RightsValue | undefined,
): { count: number; rights: Set<string>; roles: Map<string, number> } {
  const changed = { count: 0, rights: new Set<string>(), roles: new Map<string, number>() };
  if (!saved) return changed;
  for (const role of roles) {
    for (const right of rights.keys()) {
      if (chosenIn(value, role, right) === chosenIn(saved, role, right)) continue;
      changed.count += 1;
      changed.rights.add(right);
      changed.roles.set(role.id, (changed.roles.get(role.id) ?? 0) + 1);
    }
  }
  return changed;
}

/** The words below a state: whom it comes from, or that nobody gives it. */
const sourceOf = (words: RightsTableLabels, chosen: RightState, got: EffectiveRight) => {
  if (got.source.kind === "role") return words.from(got.source.label);
  return chosen === "inherit" ? words.notGiven : null;
};

/** The whole name of a cell. Denied by the role itself and given by nobody are two things. */
function nameOf(
  words: RightsTableLabels,
  role: RightsRole,
  right: RightsItem,
  chosen: RightState,
  got: EffectiveRight,
): string {
  const from = got.source.kind === "role" ? got.source.label : null;
  const name = words.cell(role.label, right.label, got.state, from);
  return chosen === "inherit" && from === null ? `${name}, ${words.notGiven}` : name;
}

/** All that a cell shows. */
export interface CellText {
  role: string;
  state: EffectiveRight["state"];
  name: string;
  text: string;
  source: string | null;
  inherited: boolean;
  changed: boolean;
  /** The role can't be changed, and its heading says why. */
  fixed: boolean;
}

/** What one row shows, column by column. */
export const cellsOf = (
  words: RightsTableLabels,
  roles: ReadonlyMap<string, RightsRole>,
  columns: readonly RightsRole[],
  right: RightsItem,
  value: RightsValue,
  saved: RightsValue | undefined,
): CellText[] =>
  columns.map((role) => {
    const chosen = chosenIn(value, role, right.id);
    const got = effectiveRight(roles, role.id, right.id, value);
    const changed = saved !== undefined && chosen !== chosenIn(saved, role, right.id);
    const name = nameOf(words, role, right, chosen, got);
    return {
      role: role.id,
      state: got.state,
      name: changed ? `${name}, ${words.changed}` : name,
      text: words[got.state],
      source: sourceOf(words, chosen, got),
      inherited: chosen === "inherit",
      changed,
      fixed: role.fixed !== undefined,
    };
  });

/** What "from above" would give, for the menu. */
export function aboveOf(
  words: RightsTableLabels,
  roles: ReadonlyMap<string, RightsRole>,
  role: RightsRole,
  right: string,
  value: RightsValue,
): string {
  const without = { ...value, [role.id]: { ...value[role.id], [right]: "inherit" as const } };
  const got = effectiveRight(roles, role.id, right, without);
  return `${words[got.state]}, ${sourceOf(words, "inherit", got)}`;
}

export const namesOf = (rights: ReadonlyMap<string, RightsItem>, ids: readonly string[] = []) =>
  ids.flatMap((id) => rights.get(id)?.label ?? []);

/** What a press gives: the choice after the one that stands there, if there is another. */
export function nextState(value: RightsValue, role: RightsRole, right: RightsItem) {
  const choices = choicesOf(right, role);
  const chosen = chosenIn(value, role, right.id);
  const next = choices[(choices.indexOf(chosen) + 1) % choices.length];
  return next === chosen ? undefined : next;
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

/** What a choice gives: the new value, what to tell the app, and what to say. */
export function picked(
  words: RightsTableLabels,
  roles: ReadonlyMap<string, RightsRole>,
  rights: ReadonlyMap<string, RightsItem>,
  value: RightsValue,
  role: RightsRole,
  right: RightsItem,
  state: RightState,
): [RightsValue, RightsTableChange, string] {
  const { next, also } = chooseRight(roles, rights, value, role, right, state);
  const got = effectiveRight(roles, role.id, right.id, next);
  const change = { role: role.id, right: right.id, state, also };
  const name = nameOf(words, role, right, state, got);
  return [next, change, also.length > 0 ? `${name}. ${words.also(namesOf(rights, also))}` : name];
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

/**
 * Whether there is room for one role alone. By the size of the words: large ones need as much on a
 * desk as others on a phone.
 */
export const isNarrow = (width: number) =>
  width > 0 &&
  width < 36 * (Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
