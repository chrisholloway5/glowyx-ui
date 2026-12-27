/**
 * What belongs to a scope of Scope Picker, and how to write it in as few entries as it takes.
 * Kept free of "use client" so a server can ask the same.
 */

export interface ScopeEntry {
  id: string;
  /** With all below it, also later ones. */
  below: boolean;
}

export interface Scope {
  include: readonly ScopeEntry[];
  except: readonly ScopeEntry[];
}

/**
 * Whether the unit at the end of `path`, the ids from the top down to it, is in the scope. The
 * nearest entry that speaks of it decides: for the unit itself one without all below comes first.
 */
export function inScope(scope: Scope, path: readonly string[]): boolean {
  for (let index = path.length - 1; index >= 0; index -= 1) {
    const speaks = (list: readonly ScopeEntry[], below: boolean) =>
      list.some((entry) => entry.id === path[index] && entry.below === below);
    if (index === path.length - 1) {
      if (speaks(scope.except, false)) return false;
      if (speaks(scope.include, false)) return true;
    }
    if (speaks(scope.except, true)) return false;
    if (speaks(scope.include, true)) return true;
  }
  return false;
}

/** Whether something below `node`, whose ids from the top are `path`, is not as the unit itself (`on`). */
export function differsBelow<Node>(
  scope: Scope,
  path: readonly string[],
  on: boolean,
  node: Node,
  idOf: (node: Node) => string,
  below: (node: Node) => readonly Node[] | undefined,
): boolean {
  return !!below(node)?.some((child) => {
    const at = [...path, idOf(child)];
    return inScope(scope, at) !== on || differsBelow(scope, at, on, child, idOf, below);
  });
}

/** Takes out what another entry covers already. `pathOf` gives the ids from the top, if it is known. */
export function tidyScope(
  scope: Scope,
  pathOf: (id: string) => readonly string[] | undefined,
): Scope {
  let tidy = scope;
  for (const list of ["except", "include"] as const) {
    for (const entry of scope[list]) {
      const path = pathOf(entry.id);
      if (!path) continue;
      const without = { ...tidy, [list]: tidy[list].filter((one) => one !== entry) };
      // The unit itself and whatever comes below it later: neither may change.
      const changes = [path, [...path, ""]].some(
        (at) => inScope(without, at) !== inScope(tidy, at),
      );
      if (!changes) tidy = without;
    }
  }
  return tidy;
}

/**
 * The scope after a press on a unit: with it and all below, with it alone, or without it. `ids` are the
 * unit's own and those of all that are known below it: what was said of them before is taken back.
 */
export function changeScope(
  scope: Scope,
  path: readonly string[],
  ids: readonly string[],
  wanted: "all" | "only" | "out",
): Scope {
  const id = path[path.length - 1] as string;
  const others = (list: readonly ScopeEntry[]) => list.filter((entry) => !ids.includes(entry.id));
  let next: Scope = { include: others(scope.include), except: others(scope.except) };
  const add = (list: "include" | "except", below: boolean) => {
    next = { ...next, [list]: [...next[list], { id, below }] };
  };
  // Whether the unit, and what is below it, is in by something above it.
  const covered = inScope(next, path);
  if (wanted === "all") {
    if (!covered) add("include", true);
  } else if (covered) {
    // Below it all goes out, also what isn't loaded and what comes later.
    add("except", true);
    if (wanted === "only") add("include", false);
  } else if (wanted === "only") add("include", false);
  return next;
}

type Named = { name: string; below: boolean };

/** The entries by name for a sentence. A unit alone in a larger one is said by what is left out below it. */
export function nameScope(
  { include, except }: Scope,
  nameOf: (id: string) => string,
  belowOf: (name: string) => string,
): [include: Named[], except: Named[]] {
  const has = (list: readonly ScopeEntry[], { id, below }: ScopeEntry) =>
    list.some((entry) => entry.id === id && entry.below !== below);
  const named = ({ id, below }: ScopeEntry) => ({ name: nameOf(id), below });
  return [
    include.filter((entry) => entry.below || !has(except, entry)).map(named),
    except.map((entry) => {
      const each = named(entry);
      return has(include, entry) ? { ...each, name: belowOf(each.name) } : each;
    }),
  ];
}
