"use client";

import { cn } from "cn";
import { ChevronRightIcon, EllipsisIcon } from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type RefAttributes,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { Button } from "./button.js";
import { Checkbox } from "./checkbox.js";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "./menu.js";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.js";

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
 * nearest entry that speaks of it decides.
 */
export function inScope(scope: Scope, path: readonly string[]): boolean {
  for (let index = path.length - 1; index >= 0; index -= 1) {
    const speaks = ({ id, below }: ScopeEntry) =>
      id === path[index] && (below || index === path.length - 1);
    if (scope.except.some(speaks)) return false;
    if (scope.include.some(speaks)) return true;
  }
  return false;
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

export interface ScopePickerLabels {
  /** Default "Sales and all below, except Porto: 214 people". */
  sentence: (
    include: readonly { name: string; below: boolean }[],
    except: readonly { name: string; below: boolean }[],
    count: string | null,
  ) => string;
  /** With no unit chosen. Default "No unit chosen". */
  none: string;
  /** Default "Unknown unit". */
  unknown: string;
  /** Default "Show the units below Sales". */
  expand: (name: string) => string;
  /** Names the menu of a unit. Default "More for Sales". */
  more: (name: string) => string;
  /** Default "Only this one". */
  only: string;
  /** Default "This and all below". */
  all: string;
  /** Default "Take out". */
  takeOut: string;
  /** Default "Loading". */
  loading: string;
  /** Default "Couldn't load the units. Try again". */
  retry: string;
}

export interface ScopePickerOwnProps<Node> {
  nodes: readonly Node[];
  getId: (node: Node) => string;
  getLabel: (node: Node) => string;
  /** `undefined` for a leaf, and for one whose units `loadChildren` brings. */
  getChildren: (node: Node) => readonly Node[] | undefined;
  /** Brings the units below, when a unit is first opened. */
  loadChildren?: ((node: Node) => Promise<readonly Node[]>) | undefined;
  value?: Scope | undefined;
  /** Default nothing. */
  defaultValue?: Scope | undefined;
  onValueChange?: ((value: Scope) => void) | undefined;
  /** How many people or things the scope holds. */
  count?: ((scope: Scope, signal: AbortSignal) => Promise<number> | number) | undefined;
  /** Default the number with "people". */
  countLabel?: ((count: number) => string) | undefined;
  /** Stands for all units. Default `"The whole company"`. */
  everyoneLabel?: string | undefined;
  /** A field that opens the units, or the units in the page. Default `"field"`. */
  variant?: "field" | "inline" | undefined;
  /** The name in a form, which gets the scope as JSON. */
  name?: string | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Holds the form back without a unit. Default `false`. */
  required?: boolean | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
  /** Default `false`. */
  readOnly?: boolean | undefined;
  /** The language of the count. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  labels?: Partial<ScopePickerLabels> | undefined;
}

export type ScopePickerProps<Node = unknown> = ScopePickerOwnProps<Node> &
  Omit<PartProps<"div">, keyof ScopePickerOwnProps<Node> | "children">;

const named = ({ name, below }: { name: string; below: boolean }) =>
  below ? `${name} and all below` : name;

const defaults: ScopePickerLabels = {
  sentence: (include, except, count) =>
    `${include.map(named).join(", ")}${except.length ? `, except ${except.map(({ name }) => name).join(", ")}` : ""}${count ? `: ${count}` : ""}`,
  none: "No unit chosen",
  unknown: "Unknown unit",
  expand: (name) => `Show the units below ${name}`,
  more: (name) => `More for ${name}`,
  only: "Only this one",
  all: "This and all below",
  takeOut: "Take out",
  loading: "Loading",
  retry: "Load again",
};

const empty: Scope = { include: [], except: [] };
const without = (list: readonly ScopeEntry[], ids: ReadonlySet<string>) =>
  list.filter(({ id }) => !ids.has(id));

interface Tree {
  id: (node: unknown) => string;
  label: (node: unknown) => string;
  children: (node: unknown) => readonly unknown[] | undefined;
  load: ((node: unknown) => Promise<readonly unknown[]>) | undefined;
  loaded: ReadonlyMap<string, readonly unknown[]>;
  setLoaded: (id: string, nodes: readonly unknown[]) => void;
  scope: Scope;
  change: (scope: Scope) => void;
  fixed: boolean;
  say: ScopePickerLabels;
}

/** The ids of a unit and of all that are known below it. */
function idsOf(tree: Tree, node: unknown): string[] {
  const id = tree.id(node);
  const below = tree.children(node) ?? tree.loaded.get(id) ?? [];
  return [id, ...below.flatMap((child) => idsOf(tree, child))];
}

/** Whether something known below differs from the unit itself. */
function mixed(tree: Tree, node: unknown, path: readonly string[], on: boolean): boolean {
  const below = tree.children(node) ?? tree.loaded.get(tree.id(node)) ?? [];
  return below.some((child) => {
    const at = [...path, tree.id(child)];
    return inScope(tree.scope, at) !== on || mixed(tree, child, at, on);
  });
}

function Unit({ tree, node, above }: { tree: Tree; node: unknown; above: readonly string[] }) {
  const id = tree.id(node);
  const name = tree.label(node);
  const path = [...above, id];
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<"loading" | "failed" | null>(null);
  const [menu, setMenu] = useState(false);
  const known = tree.children(node) ?? tree.loaded.get(id);
  const expands = known ? known.length > 0 : tree.load !== undefined;
  const on = inScope(tree.scope, path);
  const some = mixed(tree, node, path, on);
  const { say, scope } = tree;

  function load() {
    if (known || !tree.load) return;
    setState("loading");
    tree.load(node).then(
      (nodes) => {
        tree.setLoaded(id, nodes);
        setState(null);
      },
      () => setState("failed"),
    );
  }

  /** The entries without this unit and what is below it, then with what is asked. */
  function set(wanted: "all" | "only" | "out") {
    const ids = new Set(idsOf(tree, node));
    let next: Scope = { include: without(scope.include, ids), except: without(scope.except, ids) };
    if (wanted === "out") {
      if (inScope(next, path)) next = { ...next, except: [...next.except, { id, below: true }] };
    } else if (wanted === "all") {
      if (!inScope(next, path) || !inScope(next, [...path, ""])) {
        next = { ...next, include: [...next.include, { id, below: true }] };
      }
    } else {
      if (!inScope(next, path))
        next = { ...next, include: [...next.include, { id, below: false }] };
      // Covered from above: what is below goes out.
      if (inScope(next, [...path, ""])) {
        const out = (known ?? []).map((child) => ({ id: tree.id(child), below: true }));
        next = { ...next, except: [...next.except, ...out] };
      }
    }
    tree.change(next);
  }

  return (
    <li
      data-slot="scope-picker-unit"
      data-state={some ? "mixed" : on ? "on" : "off"}
      className="flex min-w-0 flex-col"
    >
      <div data-slot="scope-picker-row" className="flex min-w-0 items-center gap-1">
        {expands ? (
          <Button
            variant="ghost"
            size="sm"
            className="size-6 shrink-0 px-0"
            aria-expanded={open}
            aria-label={say.expand(name)}
            onClick={() => {
              setOpen(!open);
              if (!open) load();
            }}
          >
            <ChevronRightIcon
              data-slot="scope-picker-icon"
              aria-hidden="true"
              className={cn("size-4", open ? "rotate-90" : "rtl:-scale-x-100")}
            />
          </Button>
        ) : (
          <span data-slot="scope-picker-gap" aria-hidden="true" className="size-6" />
        )}
        <label
          data-slot="scope-picker-choice"
          className="flex min-h-6 min-w-0 flex-1 items-center gap-2"
        >
          <Checkbox
            checked={on && !some}
            indeterminate={some}
            disabled={tree.fixed}
            onCheckedChange={() => set(on && !some ? "out" : "all")}
            onKeyDown={(event) => {
              if (event.key !== "ContextMenu" && !(event.shiftKey && event.key === "F10")) return;
              event.preventDefault();
              setMenu(true);
            }}
          />
          <span data-slot="scope-picker-name" className="wrap-anywhere min-w-0">
            <bdi>{name}</bdi>
          </span>
        </label>
        {!tree.fixed && (
          <Menu open={menu} onOpenChange={setMenu}>
            <MenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="sm"
                  className="size-6 shrink-0 px-0"
                  aria-label={say.more(name)}
                />
              }
            >
              <EllipsisIcon data-slot="scope-picker-icon" aria-hidden="true" className="size-4" />
            </MenuTrigger>
            <MenuContent>
              <MenuItem onClick={() => set("only")}>{say.only}</MenuItem>
              <MenuItem onClick={() => set("all")}>{say.all}</MenuItem>
              <MenuItem onClick={() => set("out")}>{say.takeOut}</MenuItem>
            </MenuContent>
          </Menu>
        )}
      </div>
      {open && state === "loading" && (
        <span data-slot="scope-picker-loading" className="ps-8 text-muted-foreground">
          {say.loading}
        </span>
      )}
      {open && state === "failed" && (
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          onClick={(event) => {
            event.currentTarget.parentElement?.querySelector("button")?.focus();
            load();
          }}
        >
          {say.retry}
        </Button>
      )}
      {open && known && (
        <ul data-slot="scope-picker-units" className="m-0 flex list-none flex-col gap-1 ps-6 pt-1">
          {known.map((child) => (
            <Unit key={tree.id(child)} tree={tree} node={child} above={path} />
          ))}
        </ul>
      )}
    </li>
  );
}

const sizes = { sm: "gap-1.5 text-sm", md: "gap-2 text-sm", lg: "gap-3 text-base" };

const Picker = forwardRef<HTMLElement, ScopePickerProps>(function ScopePicker(
  {
    nodes,
    getId,
    getLabel,
    getChildren,
    loadChildren,
    value,
    defaultValue = empty,
    onValueChange,
    count,
    countLabel,
    everyoneLabel = "The whole company",
    variant = "field",
    name,
    size = "md",
    required = false,
    disabled = false,
    readOnly = false,
    locale,
    labels,
    className,
    ...props
  },
  ref,
) {
  const say = { ...defaults, ...labels };
  const id = useId();
  const [scope, setScope] = useControllableState<Scope, never[]>({
    value,
    defaultValue,
    onValueChange: onValueChange as ((value: Scope) => void) | undefined,
    name: "value",
  });
  const [loaded, setLoaded] = useState<ReadonlyMap<string, readonly unknown[]>>(new Map());

  // Every unit that is known, with the ids from the top down to it.
  const known = new Map<string, { name: string; path: string[] }>();
  const walk = (list: readonly unknown[], above: string[]) => {
    for (const node of list) {
      const own = getId(node);
      const path = [...above, own];
      known.set(own, { name: getLabel(node), path });
      walk(getChildren(node) ?? loaded.get(own) ?? [], path);
    }
  };
  walk(nodes, []);

  const tree: Tree = {
    id: getId,
    label: getLabel,
    children: getChildren,
    load: loadChildren,
    loaded,
    setLoaded: (unit, list) => setLoaded((last) => new Map(last).set(unit, list)),
    scope,
    change: (next) => setScope(tidyScope(next, (unit) => known.get(unit)?.path)),
    fixed: disabled || readOnly,
    say,
  };

  // The number of the scope that is shown now, and of no earlier one.
  const posted = JSON.stringify(scope);
  const [counted, setCounted] = useState<{ of: string; count: number } | null>(null);
  const { announce, region } = useAnnounce({ delay: 600 });
  const label = (n: number) =>
    countLabel?.(n) ?? `${new Intl.NumberFormat(locale).format(n)} people`;
  const ask = useStableCallback(async (signal: AbortSignal) => {
    const found = await count?.(scope, signal);
    if (found === undefined || signal.aborted) return;
    setCounted({ of: posted, count: found });
    announce(label(found));
  });
  const counts = count !== undefined;
  // biome-ignore lint/correctness/useExhaustiveDependencies: each scope is counted anew
  useEffect(() => {
    if (!counts) return;
    const controller = new AbortController();
    ask(controller.signal).catch(() => {});
    return () => controller.abort();
  }, [posted, counts, ask]);

  const names = (list: readonly ScopeEntry[]) =>
    list.map(({ id: unit, below }) => ({ name: known.get(unit)?.name ?? say.unknown, below }));
  const whole =
    nodes.length > 0 &&
    scope.except.length === 0 &&
    nodes.every((node) => scope.include.some((entry) => entry.id === getId(node) && entry.below));
  const amount = counted?.of === posted ? label(counted.count) : null;
  const sentence =
    scope.include.length === 0
      ? say.none
      : whole
        ? `${everyoneLabel}${amount ? `: ${amount}` : ""}`
        : say.sentence(names(scope.include), names(scope.except), amount);

  const units = (
    <ul data-slot="scope-picker-units" className="m-0 flex list-none flex-col gap-1 p-0">
      {nodes.map((node) => (
        <Unit key={getId(node)} tree={tree} node={node} above={[]} />
      ))}
    </ul>
  );
  const field = useRef<HTMLInputElement>(null);

  return usePart(
    "div",
    "scope-picker",
    cn("relative flex w-full min-w-0 flex-col text-foreground", sizes[size], className),
    {
      ...props,
      children: (
        <>
          {region}
          {variant === "field" ? (
            <Popover>
              <PopoverTrigger
                render={
                  <Button
                    variant="outline"
                    className="wrap-anywhere h-auto min-h-10 w-full justify-start whitespace-normal py-2 text-start"
                  />
                }
                disabled={disabled}
                aria-describedby={`${id}-sentence`}
              >
                {sentence}
              </PopoverTrigger>
              <PopoverContent className="max-h-80 overflow-y-auto">{units}</PopoverContent>
            </Popover>
          ) : (
            units
          )}
          <p
            id={`${id}-sentence`}
            data-slot="scope-picker-sentence"
            className={cn(
              "wrap-anywhere m-0 text-muted-foreground",
              variant === "field" && "sr-only",
            )}
          >
            {sentence}
          </p>
          {(name !== undefined || required) && (
            <input
              ref={field}
              data-slot="scope-picker-input"
              className="sr-only bottom-0"
              tabIndex={-1}
              aria-hidden="true"
              name={name}
              required={required}
              disabled={disabled}
              value={required && scope.include.length === 0 ? "" : posted}
              onChange={() => {}}
            />
          )}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-size": size, "data-variant": variant },
  );
});

/**
 * Sets for which part of a company something holds: a unit, all below it, except some, with how many
 * that is.
 */
export const ScopePicker = Picker as <Node>(
  props: ScopePickerProps<Node> & RefAttributes<HTMLElement>,
) => ReactElement;
