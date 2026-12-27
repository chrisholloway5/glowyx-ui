"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import { ChevronRightIcon, EllipsisIcon } from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  memo,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import {
  changeScope,
  differsBelow,
  inScope,
  nameScope,
  type Scope,
  tidyScope,
} from "../../lib/scope-picker-rules.js";
import { scopePickerWords } from "../../lib/scope-picker-words.js";
import { Button } from "./button.js";
import { Checkbox } from "./checkbox.js";
import { FormValue } from "./form-value.js";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "./menu.js";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.js";

export interface ScopePickerLabels {
  /** Default "Sales and all below, except Porto: 214 people". */
  sentence: (
    include: readonly { name: string; below: boolean }[],
    except: readonly { name: string; below: boolean }[],
    count: string | null,
  ) => string;
  /** A unit of which only what is below it is left out. Default "all below Sales". */
  below: (name: string) => string;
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
  /** Default "Couldn’t load the units. Try again". */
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
  /** Default "214 people". */
  countLabel?: ((count: number) => string) | undefined;
  /** Stands for all units. Default `"The whole company"`. */
  everyoneLabel?: string | undefined;
  /** A field that opens the units, or the units in the page. Default `"field"`. */
  variant?: "field" | "inline" | undefined;
  /** The name in a form, which gets the scope as JSON, and nothing without a unit. */
  name?: string | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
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

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;
const empty: Scope = { include: [], except: [] };
const sameScope = (a: Scope, b: Scope) => JSON.stringify(a) === JSON.stringify(b);

interface Tree {
  id: (node: unknown) => string;
  label: (node: unknown) => string;
  children: (node: unknown) => readonly unknown[] | undefined;
  load: ((node: unknown) => Promise<readonly unknown[]>) | undefined;
  loaded: ReadonlyMap<string, readonly unknown[]>;
  setLoaded: (id: string, nodes: readonly unknown[]) => void;
  announce: (text: string) => void;
  scope: Scope;
  change: (scope: Scope) => void;
  disabled: boolean;
  readOnly: boolean;
  say: ScopePickerLabels;
}

/** The units right below one, as far as they are known. */
const unitsBelow = (tree: Tree, node: unknown) =>
  tree.children(node) ?? tree.loaded.get(tree.id(node));

/** The ids of a unit and of all that are known below it. */
const idsOf = (tree: Tree, node: unknown): string[] => [
  tree.id(node),
  ...(unitsBelow(tree, node) ?? []).flatMap((child) => idsOf(tree, child)),
];

/**
 * The row of a unit. It is the costly part, and is drawn again only when something in it changes:
 * what it is given is text and yes or no, and functions that stay the same.
 */
const Row = memo(function Row({
  name,
  checked,
  open,
  disabled,
  readOnly,
  say,
  toggle,
  set,
}: {
  name: string;
  checked: boolean | "mixed";
  /** `null` where nothing is below. */
  open: boolean | null;
  disabled: boolean;
  readOnly: boolean;
  say: ScopePickerLabels;
  toggle: () => void;
  set: (wanted: "all" | "only" | "out") => void;
}) {
  const [menu, setMenu] = useState(false);
  const fixed = disabled || readOnly;
  return (
    <div data-slot="scope-picker-row" className="flex min-w-0 items-center gap-1">
      {open !== null ? (
        <Button
          variant="ghost"
          size="sm"
          className="size-6 shrink-0 px-0"
          aria-expanded={open}
          aria-label={say.expand(name)}
          onClick={toggle}
        >
          <ChevronRightIcon
            data-slot="scope-picker-icon"
            aria-hidden="true"
            className={cn("size-4", open ? "rotate-90" : "rtl:-scale-x-100")}
          />
        </Button>
      ) : (
        <span data-slot="scope-picker-gap" className="size-6" />
      )}
      <label
        data-slot="scope-picker-choice"
        className="flex min-h-6 min-w-0 flex-1 items-center gap-2"
      >
        {/* In a Field, Base UI gives every checkbox the Field's own label. This keeps them to the group. */}
        <BaseField.Root render={contentsOnly}>
          <Checkbox
            checked={checked === true}
            indeterminate={checked === "mixed"}
            disabled={disabled}
            readOnly={readOnly}
            onCheckedChange={() => set(checked === true ? "out" : "all")}
            onKeyDown={(event: KeyboardEvent) => {
              const asksMenu =
                event.key === "ContextMenu" || (event.shiftKey && event.key === "F10");
              if (fixed || !asksMenu) return;
              event.preventDefault();
              setMenu(true);
            }}
          />
        </BaseField.Root>
        <span data-slot="scope-picker-name" className="wrap-anywhere min-w-0">
          <bdi>{name}</bdi>
        </span>
      </label>
      {!fixed && (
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
  );
});

function Unit({ tree, node, above }: { tree: Tree; node: unknown; above: readonly string[] }) {
  const id = tree.id(node);
  const name = tree.label(node);
  const path = [...above, id];
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<"loading" | "failed" | null>(null);
  const known = unitsBelow(tree, node);
  const expands = known ? known.length > 0 : tree.load !== undefined;
  const on = inScope(tree.scope, path);
  const some =
    (expands && inScope(tree.scope, [...path, ""]) !== on) ||
    differsBelow(tree.scope, path, on, node, tree.id, (one) => unitsBelow(tree, one));
  const { say, scope } = tree;

  function load() {
    if (known || !tree.load || state === "loading") return;
    setState("loading");
    tree.announce(say.loading);
    tree.load(node).then(
      (nodes) => {
        tree.setLoaded(id, nodes);
        setState(null);
      },
      () => {
        setState("failed");
        tree.announce(say.retry);
      },
    );
  }
  const toggle = useStableCallback(() => {
    setOpen(!open);
    if (!open) load();
  });

  const set = useStableCallback((wanted: "all" | "only" | "out") => {
    tree.change(changeScope(scope, path, idsOf(tree, node), wanted));
  });

  return (
    <li
      data-slot="scope-picker-unit"
      data-state={some ? "mixed" : on ? "on" : "off"}
      className="flex min-w-0 flex-col"
    >
      <Row
        name={name}
        checked={some ? "mixed" : on}
        open={expands ? open : null}
        disabled={tree.disabled}
        readOnly={tree.readOnly}
        say={say}
        toggle={toggle}
        set={set}
      />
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
    form,
    size = "md",
    required = false,
    disabled = false,
    readOnly = false,
    locale: given,
    labels,
    className,
    "aria-label": title,
    "aria-labelledby": titledBy,
    "aria-describedby": describedBy,
    ...props
  },
  forwardedRef,
) {
  const say = useMemo(() => ({ ...scopePickerWords, ...labels }), [labels]);
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const { key: resets, ref: resetRef } = useFormReset(root);
  const ref = useMergedRefs(resetRef, forwardedRef);
  const [scope, setOwn] = useResetValue(resets, value, defaultValue, sameScope);
  const setScope = (next: Scope) => {
    setOwn(next);
    onValueChange?.(next);
  };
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

  const { announce, region } = useAnnounce({ delay: 600 });
  const treeOf = (isDisabled: boolean): Tree => ({
    id: getId,
    label: getLabel,
    children: getChildren,
    load: loadChildren,
    loaded,
    setLoaded: (unit, list) => setLoaded((last) => new Map(last).set(unit, list)),
    scope,
    change: (next) => setScope(tidyScope(next, (unit) => known.get(unit)?.path)),
    disabled: isDisabled,
    readOnly,
    announce,
    say,
  });

  // The number of the scope that is shown now, and of no earlier one.
  const posted = JSON.stringify(scope);
  const [counted, setCounted] = useState<{ of: string; count: number } | null>(null);
  const locale = useFormatLocale(given);
  const label = (n: number) =>
    countLabel?.(n) ??
    `${new Intl.NumberFormat(locale).format(n)} ${n === 1 ? "person" : "people"}`;
  const told = useRef<string | null>(posted);
  const ask = useStableCallback(async (signal: AbortSignal) => {
    const found = await count?.(scope, signal);
    if (found === undefined || signal.aborted) return;
    setCounted({ of: posted, count: found });
    // What stands there from the start is nobody's doing, and is read with the page.
    if (told.current !== posted) announce(label(found));
    told.current = null;
  });
  const counts = count !== undefined;
  // biome-ignore lint/correctness/useExhaustiveDependencies: each scope is counted anew
  useEffect(() => {
    if (!counts) return;
    const controller = new AbortController();
    ask(controller.signal).catch(() => {});
    return () => controller.abort();
  }, [posted, counts, ask]);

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
        : say.sentence(
            ...nameScope(scope, (unit) => known.get(unit)?.name ?? say.unknown, say.below),
            amount,
          );

  // What takes the focus when nothing is chosen, or when the label is pressed.
  const [focusRef] = useState(() => ({
    get current() {
      return (
        root.current?.querySelector<HTMLElement>("[data-slot=popover-trigger], [role=checkbox]") ??
        null
      );
    },
  }));
  const units = (isDisabled: boolean) => {
    const tree = treeOf(isDisabled);
    return (
      <ul data-slot="scope-picker-units" className="m-0 flex list-none flex-col gap-1 p-0">
        {nodes.map((node) => (
          <Unit key={getId(node)} tree={tree} node={node} above={[]} />
        ))}
      </ul>
    );
  };

  return usePart(
    "div",
    "scope-picker",
    cn("relative w-full min-w-0 text-foreground", className),
    {
      ...props,
      children: (
        <>
          {region}
          <FormValue
            value={scope.include.length > 0 ? posted : null}
            {...{ name, form, required, disabled, readOnly, focusRef }}
          >
            {(field) => (
              // biome-ignore lint/a11y/useSemanticElements: a fieldset takes its name from a legend only
              <div
                role="group"
                data-slot="scope-picker-body"
                aria-label={title}
                aria-labelledby={titledBy ?? (title ? undefined : field["aria-labelledby"])}
                aria-describedby={
                  [variant === "inline" && `${id}-sentence`, describedBy, field["aria-describedby"]]
                    .filter(Boolean)
                    .join(" ") || undefined
                }
                className={cn("flex min-w-0 flex-col", sizes[size])}
                onFocus={field.onFocus}
                onBlur={field.onBlur}
              >
                {variant === "field" ? (
                  <Popover>
                    <PopoverTrigger
                      render={
                        <Button
                          variant="outline"
                          className="wrap-anywhere h-auto min-h-10 w-full justify-start whitespace-normal py-2 text-start data-invalid:border-destructive"
                        />
                      }
                      disabled={field.disabled}
                      data-invalid={field.invalid ? "" : undefined}
                    >
                      <span data-slot="scope-picker-sentence">{sentence}</span>
                    </PopoverTrigger>
                    <PopoverContent className="max-h-80 overflow-y-auto">
                      {units(field.disabled)}
                    </PopoverContent>
                  </Popover>
                ) : (
                  <>
                    {units(field.disabled)}
                    <p
                      id={`${id}-sentence`}
                      data-slot="scope-picker-sentence"
                      className="wrap-anywhere m-0 text-muted-foreground"
                    >
                      {sentence}
                    </p>
                  </>
                )}
              </div>
            )}
          </FormValue>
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
