"use client";

import type { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import { ChevronRightIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  type ReactNode,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useScrollState } from "../../hooks/use-scroll-state.js";
import {
  type CheckState,
  checkedLeaves,
  checkedValues,
  checkState,
  leavesOf,
  type OptionNode,
  toggleNode,
} from "../../lib/option-tree.js";
import { Checkbox } from "./checkbox.js";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.js";
import { FormValue, type FormValueField } from "./form-value.js";
import { ScrollBox } from "./scroll-box.js";

/** One of the `options`. With `children` it is a branch, whose box ticks what is below it. */
export interface CheckboxTreeOption extends OptionNode {
  children?: readonly CheckboxTreeOption[] | undefined;
  /** A line below the label. */
  description?: ReactNode | undefined;
  /** With `levels`: the values of those it has a box for. Default all, or those of the option around it. */
  levels?: readonly string[] | undefined;
}

/** A column of the grid, such as a right. */
export interface CheckboxTreeLevel {
  value: string;
  label: string;
}

/** What is ticked at an option: itself, or everything below it. */
export interface CheckboxTreeTicks {
  state: CheckState;
  ticked: number;
  total: number;
}

/** The words that the tree writes itself. */
export interface CheckboxTreeLabels {
  /** At the end of a branch, and read with it. Default "3 of 8". */
  count: (ticked: number, total: number) => string;
  /** The name of the arrow that opens and closes a branch. Default "Parts of Invoices". */
  toggle: (option: string) => string;
  /** The name of a box in the grid. Default "Invoices, Write". */
  box: (option: string, level: string) => string;
  /** The name of the box that ticks a whole column. Default "All, Write". */
  column: (level: string) => string;
  /** Said when `requires` has ticked more than was pressed. Default "Read was ticked too". */
  tickedToo: (names: readonly string[]) => string;
  /** Said when `requires` has unticked more than was pressed. Default "Write was unticked too". */
  untickedToo: (names: readonly string[]) => string;
}

/** Base UI's details: the event, and `cancel()`, which leaves everything as it was. */
export type CheckboxTreeChangeDetails = BaseCheckbox.Root.ChangeEventDetails;

export interface CheckboxTreeOwnProps {
  /** The options, each with those below it. No two have the same value. */
  options: readonly CheckboxTreeOption[];
  /**
   * What is ticked, when you control it. A branch stands for all below it, whatever `returns` says.
   * With `levels` each entry is an option and a level, as `"invoices:write"`.
   */
  value?: readonly string[] | undefined;
  /** What is ticked at the start, and after a form's reset. Default none. */
  defaultValue?: readonly string[] | undefined;
  /** Runs with all that is ticked now, in the order of the options. */
  onValueChange?: ((value: string[], details: CheckboxTreeChangeDetails) => void) | undefined;
  /**
   * What `onValueChange` and the form get: only `"leaves"`, the ends of the branches; `"top"`, a branch
   * in place of all below it once all is ticked; or `"all"`, both. Default `"leaves"`.
   */
  returns?: "leaves" | "top" | "all" | undefined;
  /** Makes it a grid with a column of boxes for each of these, such as read and write. */
  levels?: readonly CheckboxTreeLevel[] | undefined;
  /**
   * What needs what: `{ write: "read" }` ticks read with write, and unticks write with read. The names
   * are those of `levels`, or of options in a tree without them. What was changed so is said aloud.
   */
  requires?: Readonly<Record<string, string | readonly string[]>> | undefined;
  /** Lets people open and close the branches. Default `true`. */
  expandable?: boolean | undefined;
  /** The values of the open branches, or `"all"`, when you control them. */
  expanded?: "all" | readonly string[] | undefined;
  /** The branches that are open at the start. Default `"all"`. */
  defaultExpanded?: "all" | readonly string[] | undefined;
  /** Runs with the values of all open branches. */
  onExpandedChange?: ((expanded: string[]) => void) | undefined;
  /** Draws a label of your own. Leave out what can be pressed: the label ticks the box. */
  renderLabel?: ((option: CheckboxTreeOption, ticks: CheckboxTreeTicks) => ReactNode) | undefined;
  /** Shows at each branch how many below it are ticked. The grid never does. Default `true`. */
  showCounts?: boolean | undefined;
  /** The name in the form's data. A Field's name wins. */
  name?: string | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** Holds the form back until something is ticked. Default `false`. */
  required?: boolean | undefined;
  /** Takes all of it out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** Shows what is ticked, with full contrast. It is submitted, but can't be changed. Default `false`. */
  readOnly?: boolean | undefined;
  /** Rows of 32, 36 or 44px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The words, for another language. */
  labels?: Partial<CheckboxTreeLabels> | undefined;
}

export type CheckboxTreeProps = Omit<
  ComponentPropsWithoutRef<"div">,
  keyof CheckboxTreeOwnProps | "children" | "onChange"
> &
  CheckboxTreeOwnProps;

const listed = (names: readonly string[], what: string) =>
  names.length > 3
    ? `${names.length} more were ${what} too`
    : `${names.join(", ")} ${names.length === 1 ? "was" : "were"} ${what} too`;

const defaultLabels: CheckboxTreeLabels = {
  count: (ticked, total) => `${ticked} of ${total}`,
  toggle: (option) => `Parts of ${option}`,
  box: (option, level) => `${option}, ${level}`,
  column: (level) => `All, ${level}`,
  tickedToo: (names) => listed(names, "ticked"),
  untickedToo: (names) => listed(names, "unticked"),
};

const nothing: readonly string[] = [];
const sameItems = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((item) => b.includes(item));
const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

// ---- What is ticked. A box has a key: its option's value, and in the grid the level after a colon.

/** The one column of a tree without levels. */
const single: CheckboxTreeLevel = { value: "", label: "" };
const keyOf = (option: string, level: CheckboxTreeLevel) =>
  level === single ? option : `${option}:${level.value}`;

/** The options that have a box in one column. What is out of use says so itself, a branch by what is below it. */
interface Column {
  level: CheckboxTreeLevel;
  root: OptionNode;
  nodes: ReadonlyMap<string, OptionNode>;
}

function columnOf(
  options: readonly CheckboxTreeOption[],
  level: CheckboxTreeLevel,
  isShut: (key: string) => boolean,
): Column {
  const nodes = new Map<string, OptionNode>();
  const copy = (
    from: readonly CheckboxTreeOption[],
    off: boolean,
    around: readonly string[] | undefined,
  ): OptionNode[] =>
    from.flatMap(({ value, label, children, disabled, levels = around }) => {
      const below = children && copy(children, off || disabled === true, levels);
      // An empty branch has nothing to tick.
      if (
        below ? below.length === 0 : levels && level !== single && !levels.includes(level.value)
      ) {
        return [];
      }
      const node = {
        value,
        label,
        children: below,
        disabled: below
          ? below.every((each) => each.disabled)
          : off || disabled === true || isShut(keyOf(value, level)),
      };
      nodes.set(value, node);
      return [node];
    });
  const children = copy(options, false, undefined);
  const disabled = children.every((each) => each.disabled);
  return { level, nodes, root: { value: "", label: "", children, disabled } };
}

/** The ticked leaves of a column, as values without the level. */
function ticksIn({ level, root }: Column, keys: Iterable<string>): Set<string> {
  const end = keyOf("", level);
  const own = [...keys].filter((key) => key.endsWith(end));
  return checkedLeaves(
    root.children ?? [],
    own.map((key) => key.slice(0, key.length - end.length)),
  );
}

type Links = ReadonlyMap<string, readonly string[]>;

/** Which box needs which others, by their keys. */
function linksOf(
  columns: readonly Column[],
  requires: NonNullable<CheckboxTreeOwnProps["requires"]>,
): Links {
  const links = new Map<string, string[]>();
  const leavesAt = (column: Column | undefined, value: string) => {
    const node = column?.nodes.get(value);
    return node ? leavesOf(node).map((leaf) => leaf.value) : [];
  };
  const [first] = columns;
  for (const [name, needs] of Object.entries(requires)) {
    for (const need of typeof needs === "string" ? [needs] : needs) {
      if (first?.level === single) {
        for (const leaf of leavesAt(first, name)) {
          links.set(leaf, [...(links.get(leaf) ?? []), ...leavesAt(first, need)]);
        }
        continue;
      }
      const [from, to] = [name, need].map((value) =>
        columns.find(({ level }) => level.value === value),
      );
      for (const [value, node] of from?.nodes ?? []) {
        if (!from || !to?.nodes.has(value) || node.children) continue;
        const key = keyOf(value, from.level);
        links.set(key, [...(links.get(key) ?? []), keyOf(value, to.level)]);
      }
    }
  }
  return links;
}

function turned(links: Links): Links {
  const back = new Map<string, string[]>();
  for (const [from, all] of links) {
    for (const to of all) back.set(to, [...(back.get(to) ?? []), from]);
  }
  return back;
}

/** Those and all that hangs on them, however far. */
function follow(links: Links, from: Iterable<string>): Set<string> {
  const found = new Set(from);
  // A set also visits what is added on the way.
  for (const key of found) for (const next of links.get(key) ?? []) found.add(next);
  return found;
}

// ---- The look.

const sizes = {
  sm: { row: "min-h-8 text-[0.8125rem]/5", text: "py-1.5", box: "" },
  md: { row: "min-h-9 text-sm/5", text: "py-2", box: "" },
  lg: { row: "min-h-11 text-base/6", text: "py-2.5", box: "size-5" },
};

const shutClasses =
  "cursor-(--glowyx-cursor-disabled,not-allowed) opacity-50 forced-colors:text-[GrayText] forced-colors:opacity-100";

/**
 * Nested checkboxes that stand open on the page, for rights, scopes and areas: a branch ticks all
 * below it. With `levels` each option has a box for each right. Name it with a FieldLabel or an
 * `aria-label`.
 */
export const CheckboxTree = forwardRef<HTMLDivElement, CheckboxTreeProps>(function CheckboxTree(
  {
    options,
    value,
    defaultValue = nothing,
    onValueChange,
    returns = "leaves",
    levels,
    requires,
    expandable = true,
    expanded,
    defaultExpanded = "all",
    onExpandedChange,
    renderLabel,
    showCounts = true,
    name,
    form,
    required = false,
    disabled = false,
    readOnly = false,
    size = "md",
    labels,
    className,
    "aria-label": label,
    "aria-labelledby": labelledBy,
    "aria-describedby": describedBy,
    "aria-invalid": ariaInvalid,
    ...props
  },
  forwardedRef,
) {
  const id = useId();
  const words = { ...defaultLabels, ...labels };
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(forwardedRef, () => root.current as HTMLDivElement, []);
  const { key: resets, ref } = useFormReset(root);
  // By key and in leaves, once somebody has pressed: a branch that gets another child later is then
  // mixed, and doesn't take the new right for granted.
  const [current, setCurrent] = useResetValue(resets, value, defaultValue, sameItems);
  const [ownExpanded, setOwnExpanded] = useState(defaultExpanded);
  const { announce, region } = useAnnounce();
  const isGrid = levels !== undefined;

  const { plain, needs, neededBy } = useMemo(() => {
    const plain = (levels ?? [single]).map((level) => columnOf(options, level, () => false));
    const needs = linksOf(plain, requires ?? {});
    return { plain, needs, neededBy: turned(needs) };
  }, [options, levels, requires]);

  /** The ticked leaves by key, those of an option that isn't here too. */
  const ticked = new Set(
    isGrid
      ? current.filter((key) => !levels.some((level) => key.endsWith(keyOf("", level))))
      : undefined,
  );
  const shut = new Set<string>();
  for (const column of plain) {
    for (const leaf of ticksIn(column, current)) ticked.add(keyOf(leaf, column.level));
    for (const [option, node] of column.nodes) {
      if (node.disabled && !node.children) shut.add(keyOf(option, column.level));
    }
  }
  // A right that needs one which can't be given can't be given either, and one that such a right
  // needs can't be taken.
  const isTied = (key: string) => {
    const isOn = ticked.has(key);
    const others = follow(isOn ? neededBy : needs, [key]);
    others.delete(key);
    return [...others].some((other) => shut.has(other) && ticked.has(other) === isOn);
  };
  const columns =
    needs.size === 0 ? plain : plain.map(({ level }) => columnOf(options, level, isTied));
  const sets = columns.map((column) => ticksIn(column, ticked));

  /** What the owner and the form get for a set of keys. */
  const outOf = (keys: ReadonlySet<string>): string[] => {
    const known = new Set<string>();
    const places = new Map<string, number>();
    const visit = (from: readonly CheckboxTreeOption[]) => {
      for (const option of from) {
        columns.forEach(({ level }) => {
          places.set(keyOf(option.value, level), places.size);
        });
        visit(option.children ?? []);
      }
    };
    visit(options);
    for (const column of columns) {
      const own = checkedValues(column.root.children ?? [], ticksIn(column, keys), returns);
      for (const option of own) known.add(keyOf(option, column.level));
    }
    // What belongs to no column stays as it came.
    for (const each of keys) {
      if (!columns.some(({ level }) => each.endsWith(keyOf("", level)))) known.add(each);
    }
    const last = places.size;
    return [...known].sort((a, b) => (places.get(a) ?? last) - (places.get(b) ?? last));
  };

  const nameOf = (key: string) => {
    for (const { level, nodes } of columns) {
      const end = keyOf("", level);
      const node = key.endsWith(end) && nodes.get(key.slice(0, key.length - end.length));
      if (node) return isGrid ? words.box(node.label, level.label) : node.label;
    }
    return key;
  };

  const press = (at: number, node: OptionNode, details: CheckboxTreeChangeDetails) => {
    const column = columns[at] as Column;
    const before = sets[at] as Set<string>;
    const after = toggleNode([node], before, node.value);
    const isOn = after.size > before.size;
    const [more, less] = isOn ? [after, before] : [before, after];
    const pressed = [...more]
      .filter((option) => !less.has(option))
      .map((option) => keyOf(option, column.level));
    const next = new Set(ticked);
    const byRule: string[] = [];
    for (const key of follow(isOn ? needs : neededBy, pressed)) {
      if (next.has(key) !== isOn && !pressed.includes(key)) byRule.push(nameOf(key));
      if (isOn) next.add(key);
      else next.delete(key);
    }
    onValueChange?.(outOf(next), details);
    if (details.isCanceled) return;
    setCurrent([...next]);
    if (byRule.length > 0) announce((isOn ? words.tickedToo : words.untickedToo)(byRule));
  };

  // ---- The branches.

  const open = expanded ?? ownExpanded;
  const isOpen = (option: string) => !expandable || open === "all" || open.includes(option);
  const setOpen = (option: string, isNow: boolean) => {
    const branches: string[] = [];
    const visit = (from: readonly CheckboxTreeOption[]) => {
      for (const { value, children } of from) {
        if (children?.length) branches.push(value);
        visit(children ?? []);
      }
    };
    visit(options);
    const next = branches.filter((each) => (each === option ? isNow : isOpen(each)));
    setOwnExpanded(next);
    onExpandedChange?.(next);
  };
  const hasArrows = expandable && options.some(({ children }) => !!children?.length);

  // ---- The parts.

  // While all of it fits, nothing scrolls inside, and the head can stay in view as the page scrolls.
  const scroller = useRef<HTMLElement>(null);
  const { overflowing } = useScrollState({ target: scroller, axis: "x" });
  const [isMeasured, setIsMeasured] = useState(false);
  useEffect(() => setIsMeasured(true), []);

  /** What takes the focus when the value is wrong: the first box that can be ticked. */
  const [focusRef] = useState(() => ({
    get current() {
      return (
        root.current?.querySelector<HTMLElement>("[role=checkbox]:not([data-disabled])") ?? null
      );
    },
  }));

  const boxAt = (
    at: number,
    node: OptionNode,
    field: FormValueField,
    names: BaseCheckbox.Root.Props,
  ) => {
    const state = checkState(node, sets[at] as Set<string>);
    return (
      // In a Field, Base UI gives every checkbox the Field's own label and id. This keeps them to the group.
      <BaseField.Root render={contentsOnly}>
        <Checkbox
          checked={state === true}
          indeterminate={state === "mixed"}
          disabled={field.disabled || node.disabled}
          readOnly={readOnly}
          aria-invalid={field.invalid || ariaInvalid || undefined}
          onCheckedChange={(_, details) => press(at, node, details)}
          className={sizes[size].box}
          {...names}
        />
      </BaseField.Root>
    );
  };

  const drawCell = (
    at: number,
    node: OptionNode | undefined,
    field: FormValueField,
    name: string,
  ) => {
    const isShut = field.disabled || node?.disabled;
    return (
      <div
        key={columns[at]?.level.value}
        data-slot="checkbox-tree-cell"
        className="flex w-(--glowyx-checkbox-tree-column) shrink-0"
      >
        {node && (
          // The whole cell is the target.
          // biome-ignore lint/a11y/noLabelWithoutControl: the box inside has a name of its own
          <label
            data-slot="checkbox-tree-press"
            className={cn(
              "relative flex flex-1 items-center justify-center",
              isShut
                ? "cursor-(--glowyx-cursor-disabled,not-allowed)"
                : !readOnly && "cursor-(--glowyx-cursor-action,pointer)",
            )}
          >
            {boxAt(at, node, field, { "aria-label": name })}
          </label>
        )}
      </div>
    );
  };

  const drawRow = (
    option: CheckboxTreeOption,
    rowId: string,
    depth: number,
    field: FormValueField,
  ) => {
    const isBranch = !!option.children?.length;
    const isFirst = option === options[0];
    const nodes = columns.map((column) => column.nodes.get(option.value));
    const [node] = nodes;
    const ticks: CheckboxTreeTicks = { state: false, ticked: 0, total: 0 };
    const states = nodes.flatMap((each, at) => {
      if (!each) return [];
      const leaves = leavesOf(each);
      ticks.total += leaves.length;
      ticks.ticked += leaves.filter((leaf) => sets[at]?.has(leaf.value)).length;
      return [checkState(each, sets[at] as Set<string>)];
    });
    if (states.length > 0) {
      ticks.state = states.every((state) => state === states[0]) ? (states[0] ?? false) : "mixed";
    }
    const hasCount = showCounts && !isGrid && isBranch && node !== undefined;
    const hasDescription = option.description !== undefined && option.description !== null;
    const text = renderLabel ? renderLabel(option, ticks) : option.label;
    const isShut = field.disabled || nodes.every((each) => !each || each.disabled);
    const textClasses = cn(
      "block min-w-0 wrap-anywhere",
      sizes[size].text,
      isBranch && "font-medium",
    );
    return (
      <div
        data-slot="checkbox-tree-row"
        style={{ "--glowyx-checkbox-tree-depth": depth } as CSSProperties}
        className={cn(
          "relative flex",
          sizes[size].row,
          isGrid && !isFirst && "border-border border-t",
        )}
      >
        <div
          data-slot="checkbox-tree-name"
          className={cn(
            "relative flex min-w-0 flex-1 items-start ps-[calc(var(--glowyx-checkbox-tree-depth)*var(--checkbox-tree-indent)+var(--glowyx-checkbox-tree-edge))]",
            // The names stay while the boxes scroll below them.
            isGrid && "pe-2",
            isGrid && overflowing && "sticky start-0 z-10 border-border border-e bg-background",
          )}
        >
          {Array.from({ length: isGrid ? 0 : depth }, (_, each) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: a line is its place
              key={each}
              aria-hidden="true"
              data-slot="checkbox-tree-guide"
              className="absolute inset-y-0 border-border border-s"
              style={{
                insetInlineStart: `calc(${each} * var(--checkbox-tree-indent) + var(--glowyx-checkbox-tree-edge) + ${hasArrows ? "0.75rem" : "0.5rem"})`,
              }}
            />
          ))}
          {hasArrows &&
            (isBranch ? (
              <CollapsibleTrigger
                aria-label={words.toggle(option.label)}
                data-slot="checkbox-tree-toggle"
                className={cn(
                  "me-1 inline-flex size-6 shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground",
                  size === "sm" ? "my-1" : size === "md" ? "my-1.5" : "my-2.5",
                )}
              >
                <ChevronRightIcon
                  aria-hidden="true"
                  data-slot="checkbox-tree-arrow"
                  className="size-4 transition-transform duration-150 motion-reduce:transition-none rtl:rotate-180 [[data-panel-open]>&]:rotate-90"
                />
              </CollapsibleTrigger>
            ) : (
              <span aria-hidden="true" data-slot="checkbox-tree-space" className="w-7 shrink-0" />
            ))}
          {!isGrid && node && (
            <span
              data-slot="checkbox-tree-box"
              className={cn("flex h-[1lh] items-center", sizes[size].text, "box-content")}
            >
              {boxAt(0, node, field, {
                id: `${rowId}-input`,
                "aria-labelledby": `${rowId}-label`,
                "aria-describedby":
                  [hasCount && `${rowId}-count`, hasDescription && `${rowId}-description`]
                    .filter(Boolean)
                    .join(" ") || undefined,
              })}
            </span>
          )}
          <div data-slot="checkbox-tree-text" className="min-w-0 flex-1">
            {isGrid || !node ? (
              <span id={`${rowId}-label`} data-slot="checkbox-tree-label" className={textClasses}>
                {text}
              </span>
            ) : (
              <label
                id={`${rowId}-label`}
                htmlFor={`${rowId}-input`}
                data-slot="checkbox-tree-label"
                className={cn(
                  textClasses,
                  "select-none ps-2",
                  isShut
                    ? shutClasses
                    : readOnly
                      ? "cursor-default"
                      : "cursor-(--glowyx-cursor-action,pointer)",
                )}
              >
                {text}
              </label>
            )}
            {hasDescription && (
              <div
                id={`${rowId}-description`}
                data-slot="checkbox-tree-description"
                className={cn(
                  "-mt-1.5 pb-2 text-muted-foreground text-[0.875em]/[1.45] wrap-anywhere",
                  !isGrid && node && "ps-2",
                )}
              >
                {option.description}
              </div>
            )}
          </div>
          {hasCount && (
            <span
              id={`${rowId}-count`}
              data-slot="checkbox-tree-count"
              className={cn(
                "shrink-0 ps-3 text-muted-foreground text-[0.75rem] tabular-nums",
                sizes[size].text,
              )}
            >
              {words.count(ticks.ticked, ticks.total)}
            </span>
          )}
        </div>
        {isGrid &&
          columns.map(({ level }, at) =>
            drawCell(at, nodes[at], field, words.box(option.label, level.label)),
          )}
      </div>
    );
  };

  const drawList = (
    from: readonly CheckboxTreeOption[],
    path: string,
    depth: number,
    field: FormValueField,
    labelId?: string,
  ): ReactNode => (
    // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without marks for no list
    <ul role="list" aria-labelledby={labelId} data-slot="checkbox-tree-list" className="min-w-0">
      {from.map((option, at) => {
        const rowId = `${path}-${at}`;
        const row = drawRow(option, rowId, depth, field);
        if (!option.children?.length) {
          return (
            <li key={option.value} data-slot="checkbox-tree-item">
              {row}
            </li>
          );
        }
        const below = drawList(option.children, rowId, depth + 1, field, `${rowId}-label`);
        if (!expandable) {
          return (
            <li key={option.value} data-slot="checkbox-tree-item">
              {row}
              {below}
            </li>
          );
        }
        return (
          <Collapsible
            key={option.value}
            render={<li />}
            data-slot="checkbox-tree-item"
            open={isOpen(option.value)}
            onOpenChange={(isNow) => setOpen(option.value, isNow)}
          >
            {row}
            <CollapsibleContent data-slot="checkbox-tree-branch">{below}</CollapsibleContent>
          </Collapsible>
        );
      })}
    </ul>
  );

  const drawGrid = (field: FormValueField) => (
    <ScrollBox
      ref={scroller}
      label={label ?? ""}
      aria-labelledby={labelledBy ?? (label ? undefined : field["aria-labelledby"])}
      data-slot="checkbox-tree-grid"
      className={cn(
        "rounded-lg border border-border bg-background",
        // What gets the focus doesn't stop below the names, nor below the head.
        "scroll-ps-32 [&_[role=checkbox]]:scroll-mt-[calc(4.5rem_+_max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px)))]",
        isMeasured && !overflowing && "overflow-visible",
      )}
    >
      <div
        data-slot="checkbox-tree-table"
        className="rounded-[inherit]"
        style={{
          minWidth: `calc(8rem + ${columns.length} * var(--glowyx-checkbox-tree-column))`,
        }}
      >
        <div
          data-slot="checkbox-tree-head"
          className="sticky top-[var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))] z-20 flex rounded-t-[calc(var(--radius)-1px)] border-border border-b bg-muted text-xs"
        >
          <span
            data-slot="checkbox-tree-corner"
            className={cn(
              "min-w-0 flex-1 rounded-ss-[inherit]",
              overflowing && "sticky start-0 z-10 border-border border-e bg-muted",
            )}
          />
          {columns.map(({ level, root: all }, at) => (
            // biome-ignore lint/a11y/noLabelWithoutControl: the box inside has a name of its own
            <label
              key={level.value}
              data-slot="checkbox-tree-level"
              className={cn(
                "relative flex w-(--glowyx-checkbox-tree-column) shrink-0 flex-col items-center justify-end gap-1.5 px-0.5 py-2 text-center font-medium text-muted-foreground",
                field.disabled || all.disabled
                  ? "cursor-(--glowyx-cursor-disabled,not-allowed)"
                  : !readOnly && "cursor-(--glowyx-cursor-action,pointer)",
              )}
            >
              <span data-slot="checkbox-tree-level-name" className="max-w-full wrap-anywhere">
                {level.label}
              </span>
              {boxAt(at, all, field, { "aria-label": words.column(level.label) })}
            </label>
          ))}
        </div>
        {drawList(options, `${id}-row`, 0, field)}
      </div>
    </ScrollBox>
  );

  const sent = outOf(ticked);
  return (
    <div
      {...props}
      ref={ref}
      data-slot="checkbox-tree"
      data-size={size}
      className={cn("@container/checkbox-tree relative w-full min-w-0 text-foreground", className)}
    >
      <FormValue
        value={sent.length > 0 ? sent : null}
        name={name}
        form={form}
        required={required}
        disabled={disabled}
        readOnly={readOnly}
        focusRef={focusRef}
      >
        {(field) => (
          // biome-ignore lint/a11y/useSemanticElements: a fieldset can't be laid out like this, and takes its name from a legend only
          <div
            role="group"
            aria-label={label}
            aria-labelledby={labelledBy ?? (label ? undefined : field["aria-labelledby"])}
            aria-describedby={
              [describedBy, field["aria-describedby"]].filter(Boolean).join(" ") || undefined
            }
            data-slot="checkbox-tree-body"
            className={cn(
              "[--glowyx-checkbox-tree-edge:0rem] [--checkbox-tree-indent:var(--glowyx-checkbox-tree-indent,1.5rem)]",
              isGrid &&
                "[--glowyx-checkbox-tree-column:3rem] [--glowyx-checkbox-tree-edge:0.5rem] [--checkbox-tree-indent:var(--glowyx-checkbox-tree-indent,1rem)] @md/checkbox-tree:[--glowyx-checkbox-tree-column:5.5rem] @md/checkbox-tree:[--checkbox-tree-indent:var(--glowyx-checkbox-tree-indent,1.5rem)]",
            )}
            onFocus={field.onFocus}
            onBlur={field.onBlur}
          >
            {isGrid ? drawGrid(field) : drawList(options, `${id}-row`, 0, field)}
          </div>
        )}
      </FormValue>
      {region}
    </div>
  );
});
