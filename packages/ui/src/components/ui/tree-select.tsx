"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import { CheckIcon, ChevronRightIcon, MinusIcon } from "lucide-react";
import {
  type CSSProperties,
  Fragment,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  memo,
  type ReactNode,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPartContext } from "../../hooks/part-context.js";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { type UseTreeRow, useTree } from "../../hooks/use-tree.js";
import { useVirtualRows } from "../../hooks/use-virtual-rows.js";
import { choiceClasses } from "../../lib/choice-styles.js";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import {
  type CheckState,
  checkedLeaves,
  checkedValues,
  type OptionNode,
  toggleNode,
} from "../../lib/option-tree.js";
import {
  indexOf,
  nameOf,
  type OptionIndex,
  openTo,
  searchOptions,
  statesOf,
  withLoaded,
} from "../../lib/tree-select-options.js";
import { FieldTrigger, type FieldTriggerProps, FieldTriggerValue } from "./field-trigger.js";
import { FormValue } from "./form-value.js";
import { PickerContent, PickerPartsProvider, usePicker, usePickerField } from "./picker-parts.js";
import { Popover, type PopoverContentProps, type PopoverProps, PopoverTrigger } from "./popover.js";
import { SearchField } from "./search-field.js";
import { Spinner } from "./spinner.js";

/** What it says by itself. */
export interface TreeSelectLabels {
  /** The name and the placeholder of the search. Default "Search". */
  search: string;
  /** Said once typing in the search rests. Default "12 found". */
  found: (count: number) => string;
  /** Below a search that finds more than it shows. Default "100 of 1,240 shown. Type more to find the others." */
  more: (shown: number, total: number) => string;
  /** Nothing has what was typed. Default "Nothing found". */
  noMatch: string;
  /** There are no options. Default "Nothing to choose from". */
  empty: string;
  /** While the options, or those of a branch, are on their way. Default "Loading". */
  loading: string;
  /** In a branch that couldn't be loaded. Default "Not loaded. Try again". */
  retry: string;
  /** Said when a branch couldn't be loaded. Default "Norway couldn't be loaded". */
  loadFailed: (option: string) => string;
  /** What the field shows with `display="count"`. Default "3 chosen". */
  count: (count: number) => string;
  /** The button that empties the field. Default "Clear". */
  clear: string;
}

const write = (count: number) => count.toLocaleString("en-US");

const english: TreeSelectLabels = {
  search: "Search",
  found: (count) => `${write(count)} found`,
  more: (shown, total) => `${write(shown)} of ${write(total)} shown. Type more to find the others.`,
  noMatch: "Nothing found",
  empty: "Nothing to choose from",
  loading: "Loading",
  retry: "Not loaded. Try again",
  loadFailed: (option) => `${option} couldn't be loaded`,
  count: (count) => `${write(count)} chosen`,
  clear: "Clear",
};

/** One entry of the tree. */
export interface TreeSelectOne {
  /** Several can be chosen, each with a checkbox. Default `false`. */
  multiple?: false | undefined;
  /** What is chosen, when you keep it yourself. `null` is nothing. */
  value?: string | null | undefined;
  /** What is chosen at the start, and after a reset of the form. Default nothing. */
  defaultValue?: string | null | undefined;
  onValueChange?: ((value: string | null) => void) | undefined;
}

/** Any number of entries. */
export interface TreeSelectSeveral {
  multiple: true;
  /** What is chosen, when you keep it yourself. A branch stands for all below it, unless `linked` is off. */
  value?: readonly string[] | undefined;
  /** What is chosen at the start, and after a reset of the form. Default `[]`. */
  defaultValue?: readonly string[] | undefined;
  /** Runs with all that is chosen, in the order of the options. */
  onValueChange?: ((value: string[]) => void) | undefined;
}

export interface TreeSelectOwnProps {
  /** The options, as `{ value, label, children?, disabled?, hasChildren? }`. No two have the same value. */
  options: readonly OptionNode[];
  /** Whether a branch can be chosen too, or only what has nothing below it. Default `"any"`. */
  selectable?: "any" | "leaves" | undefined;
  /** With `multiple`: a tick on a branch ticks all below it. Default `true`. */
  linked?: boolean | undefined;
  /**
   * With `multiple`, what a branch gives when all below it is ticked: the ends of the branches, the
   * branch in their place, or both. Default `"leaves"`.
   */
  returns?: "leaves" | "top" | "all" | undefined;
  /** The values of the open branches, when you control them. */
  expanded?: readonly string[] | undefined;
  /**
   * The branches that are open at first: how many levels of them, `"all"`, or their values. The way to
   * what is chosen opens by itself. Default `0`.
   */
  defaultExpanded?: number | "all" | readonly string[] | undefined;
  /** Runs with the values of all open branches. A search opens its own, and tells nobody. */
  onExpandedChange?: ((expanded: string[]) => void) | undefined;
  /**
   * Fetches what is below an option with `hasChildren` and no `children`, when it is first opened.
   * Return them, or put them into `options` yourself. When it fails, the row offers another try.
   */
  loadChildren?: ((option: OptionNode) => Promise<readonly OptionNode[] | undefined>) | undefined;
  /** The options are on their way. Default `false`. */
  loading?: boolean | undefined;
  /** Options that may be chosen before their branch was loaded, so that the field knows their names. */
  knownOptions?: readonly OptionNode[] | undefined;
  /** Whether the popup is open, when you control it. */
  open?: boolean | undefined;
  /** Whether it is open at the start. Default `false`. */
  defaultOpen?: boolean | undefined;
  onOpenChange?: PopoverProps["onOpenChange"] | undefined;
  /** The field is 32, 40 or 44px high, a row 28, 32 or 40px. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The name in the form's data. Several values are sent as one entry each. A Field's name wins. */
  name?: string | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** Holds the form back until something is chosen. Default `false`. */
  required?: boolean | undefined;
  /** Takes it out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** It can be read, focused and submitted, but nothing opens. Default `false`. */
  readOnly?: boolean | undefined;
  /** Marks it as wrong, whatever is chosen. In a Field, use the Field's own. */
  invalid?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<TreeSelectLabels> | undefined;
  /** A TreeSelectTrigger and a TreeSelectContent. */
  children?: ReactNode | undefined;
}

export type TreeSelectProps = TreeSelectOwnProps & (TreeSelectOne | TreeSelectSeveral);

type Value = string | null | readonly string[];

interface TreeSelectState
  extends Pick<TreeSelectOwnProps, "name" | "form" | "required" | "disabled" | "readOnly"> {
  options: readonly OptionNode[];
  index: OptionIndex;
  known: readonly OptionNode[];
  words: TreeSelectLabels;
  size: FieldSize;
  value: Value;
  /** What is ticked, by the ends of the branches. With one choice, that one. */
  chosen: ReadonlySet<string>;
  /** The highest options that are chosen whole. */
  tops: readonly string[];
  multiple: boolean;
  linked: boolean;
  onlyLeaves: boolean;
  loading: boolean;
  invalid: boolean;
  open: readonly string[];
  setOpen: (open: readonly string[]) => void;
  choose: (value: string) => void;
  clear: () => void;
  load: ((option: OptionNode) => Promise<void>) | undefined;
  /** What the field is called, which the popup is called too. */
  title: Title;
  setTitle: (title: Title) => void;
}

interface Title {
  label?: string | undefined;
  labelledBy?: string | undefined;
}

const [TreeSelectProvider, useTreeSelect] = createPartContext<TreeSelectState>("TreeSelect");

const nothing: readonly string[] = [];
const noOptions: readonly OptionNode[] = [];
const listOf = (value: Value): readonly string[] =>
  typeof value === "string" ? [value] : (value ?? nothing);
const isSame = (a: Value, b: Value) => {
  const [one, other] = [listOf(a), new Set(listOf(b))];
  return one.length === other.size && one.every((value) => other.has(value));
};

/**
 * Holds what is chosen from a tree of options, one or with `multiple` several, and whether the popup
 * is open. Put a TreeSelectTrigger and a TreeSelectContent into it.
 */
export function TreeSelect({
  options: ownOptions,
  multiple = false,
  value: valueProp,
  defaultValue,
  onValueChange,
  selectable = "any",
  linked = true,
  returns = "leaves",
  expanded,
  defaultExpanded = 0,
  onExpandedChange,
  loadChildren,
  loading = false,
  knownOptions = noOptions,
  open: isOpen,
  defaultOpen,
  onOpenChange,
  size = "md",
  name,
  form,
  required,
  disabled,
  readOnly,
  invalid = false,
  labels,
  children,
}: TreeSelectProps) {
  const [loaded, setLoaded] = useState<ReadonlyMap<string, readonly OptionNode[]>>(new Map());
  const options = useMemo(() => withLoaded(ownOptions, loaded), [ownOptions, loaded]);
  const index = useMemo(() => indexOf(options), [options]);
  const words = useMemo(() => ({ ...english, ...labels }), [labels]);
  const [title, setTitle] = useState<Title>({});

  const { value, setValue, parts, popoverProps } = usePicker<Value>({
    value: valueProp,
    defaultValue: defaultValue ?? (multiple ? nothing : null),
    onValueChange: onValueChange as ((value: Value) => void) | undefined,
    onOpenChange,
    same: isSame,
  });

  // ---- What is ticked. It is kept in leaves, so that a branch that gets another child is mixed then,
  // and doesn't take it for granted. A value from outside may name branches.

  const isLinked = multiple && linked;
  const [kept, setKept] = useState<{ value: Value; ticks: ReadonlySet<string> }>({
    value: nothing,
    ticks: new Set(),
  });
  const fresh = isSame(kept.value, value) ? undefined : value;
  const ticks = useMemo(() => {
    const given = fresh === undefined ? kept.ticks : new Set(listOf(fresh));
    // Also turns one whose children have come into these.
    return isLinked ? checkedLeaves(options, given) : given;
  }, [isLinked, options, fresh, kept.ticks]);
  if (fresh !== undefined || (ticks !== kept.ticks && !isSame([...ticks], [...kept.ticks]))) {
    setKept({ value, ticks });
  }

  const commit = (next: ReadonlySet<string>) => {
    let out = isLinked ? checkedValues(options, next, returns) : [...next];
    if (!isLinked) {
      const rows = index.rows.filter((row) => next.has(row.value)).map((row) => row.value);
      out = [...rows, ...out.filter((one) => !index.at(one))];
    }
    setKept({ value: out, ticks: next });
    setValue(out);
  };
  const choose = useStableCallback((one: string) => {
    if (!multiple) {
      setValue(one);
      parts.close();
    } else if (isLinked) {
      const next = toggleNode(options, ticks, one);
      if (next !== ticks) commit(next);
    } else {
      const next = new Set(ticks);
      if (!next.delete(one)) next.add(one);
      commit(next);
    }
  });
  const clear = useStableCallback(() => {
    // What is disabled was ticked by somebody else.
    if (multiple) commit(new Set([...ticks].filter((one) => index.off.has(one))));
    else setValue(null);
    parts.close();
  });

  // ---- The branches.

  const [ownOpen, setOwnOpen] = useState(defaultExpanded);
  const wanted = expanded ?? ownOpen;
  const open = useMemo(() => openTo(index, wanted), [index, wanted]);
  const setOpen = useStableCallback((next: readonly string[]) => {
    setOwnOpen(next);
    onExpandedChange?.([...next]);
  });

  /** The popup may be closed and opened again while a branch is on its way. */
  const underway = useRef(new Map<string, Promise<void>>());
  const load = useStableCallback((option: OptionNode) => {
    const before = underway.current.get(option.value);
    if (before) return before;
    const now = new Promise<readonly OptionNode[] | undefined>((resolve) =>
      resolve(loadChildren?.(option)),
    )
      .then((below) => {
        if (below) setLoaded((last) => new Map(last).set(option.value, below));
      })
      .finally(() => underway.current.delete(option.value));
    underway.current.set(option.value, now);
    return now;
  });

  const tops = useMemo(
    () => (isLinked ? checkedValues(options, ticks, "top") : listOf(value)),
    [isLinked, options, ticks, value],
  );
  return (
    <TreeSelectProvider
      value={{
        ...{ options, index, known: knownOptions, words, size, value, chosen: ticks, tops },
        ...{ multiple, linked: isLinked, onlyLeaves: selectable === "leaves", loading, invalid },
        ...{ open, setOpen, choose, clear, load: loadChildren && load, title, setTitle },
        ...{ name, form, required, disabled, readOnly },
      }}
    >
      <PickerPartsProvider value={parts}>
        <Popover open={isOpen} defaultOpen={defaultOpen} {...popoverProps}>
          {children}
        </Popover>
      </PickerPartsProvider>
    </TreeSelectProvider>
  );
}

// ---- The field.

export interface TreeSelectTriggerOwnProps {
  /**
   * How the choice shows. One: by its name, or with `"path"` by all names from the top down. Several:
   * as `"chips"`, where a whole branch is one chip, or as a `"count"`. Default the name, and chips.
   */
  display?: "chips" | "count" | "path" | undefined;
  /** Shows a button that empties the field while something is chosen. Default `false`. */
  clearable?: boolean | undefined;
  /** What stands for the chips that don't fit. Default `(count) => "+3"`. */
  moreLabel?: ((count: number) => string) | undefined;
  /** In place of what is chosen, such as a name with a picture. */
  children?: ReactNode | undefined;
}

export type TreeSelectTriggerProps = TreeSelectTriggerOwnProps &
  Omit<
    FieldTriggerProps,
    | keyof TreeSelectTriggerOwnProps
    | "align"
    | "clearLabel"
    | "disabled"
    | "form"
    | "invalid"
    | "name"
    | "onClear"
    | "popup"
    | "readOnly"
    | "required"
    | "showClear"
    | "size"
    | "value"
  >;

/** The closed field, a button that shows what is chosen. `className` styles the box around it. */
export const TreeSelectTrigger = forwardRef<HTMLButtonElement, TreeSelectTriggerProps>(
  function TreeSelectTrigger(
    { display, clearable = false, moreLabel, className, children, ...props },
    forwardedRef,
  ) {
    const state = useTreeSelect("TreeSelectTrigger");
    const { index, known, words, value, chosen, tops, multiple, clear } = state;
    const { ref: frame, onBlur: leave } = usePickerField(null);
    const button = useRef<HTMLButtonElement>(null);
    const ref = useMergedRefs(button, forwardedRef);

    const names = tops.map((one) => nameOf(one, index, known));
    const way =
      !multiple && display === "path"
        ? index.pathOf(tops[0] ?? "").map(({ label }) => label)
        : nothing;
    let shown: ReactNode;
    if (children !== undefined) shown = children;
    else if (multiple && display !== "count") {
      shown = <FieldTriggerValue chips={names} moreLabel={moreLabel} />;
    } else {
      const text = multiple ? chosen.size > 0 && words.count(chosen.size) : names[0];
      shown = (
        <FieldTriggerValue className="has-[>*]:gap-1">
          {text && (
            <>
              {way.length > 1 && (
                // The end of the way says most, so it is the last to be cut.
                <span
                  data-slot="tree-select-way"
                  className="min-w-0 shrink-999 truncate text-muted-foreground"
                >
                  {way.slice(0, -1).map((name, at) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: two levels may have the same name
                    <Fragment key={at}>
                      <bdi>{name}</bdi>
                      {at < way.length - 2 ? " / " : " /"}
                    </Fragment>
                  ))}
                </span>
              )}
              {way.length > 1 && " "}
              {/* By its own direction, or an English name in an Arabic page is cut off at its start. */}
              <span dir="auto" data-slot="tree-select-value" suppressHydrationWarning>
                {text}
              </span>
            </>
          )}
        </FieldTriggerValue>
      );
    }

    return (
      <FormValue
        value={value}
        name={state.name}
        form={state.form}
        required={state.required}
        disabled={state.disabled}
        readOnly={state.readOnly}
        focusRef={button}
      >
        {({ disabled, invalid, onFocus, onBlur, ...field }) => (
          <div
            {...mergeProps<"div">({ onFocus, onBlur }, { onBlur: leave })}
            ref={frame}
            data-slot="tree-select"
            className={cn("relative w-full min-w-0", className)}
          >
            <TitleOf
              label={props["aria-label"]}
              labelledBy={props["aria-labelledby"] ?? field["aria-labelledby"]}
            />
            <PopoverTrigger
              ref={ref}
              disabled={disabled}
              render={
                <FieldTrigger
                  {...field}
                  {...(props["aria-label"] && { "aria-labelledby": undefined })}
                  {...props}
                  aria-describedby={
                    [field["aria-describedby"], props["aria-describedby"]]
                      .filter(Boolean)
                      .join(" ") || undefined
                  }
                  size={state.size}
                  invalid={invalid || state.invalid}
                  readOnly={state.readOnly}
                  showClear={clearable}
                  clearLabel={words.clear}
                  onClear={clear}
                >
                  {shown}
                </FieldTrigger>
              }
            />
          </div>
        )}
      </FormValue>
    );
  },
);

/** Tells the popup what the field is called. */
function TitleOf({ label, labelledBy }: Title) {
  const { setTitle } = useTreeSelect("TreeSelectTrigger");
  useIsomorphicLayoutEffect(
    () => setTitle(label ? { label } : { labelledBy }),
    [label, labelledBy, setTitle],
  );
  return null;
}

// ---- The popup.

export interface TreeSelectContentOwnProps {
  /** Has a search above the tree. It looks through the labels of all options that are here. Default `true`. */
  searchable?: boolean | undefined;
  /** Draws the label of an option, such as with an icon. Leave out what can be pressed. */
  renderLabel?: ((option: OptionNode, state: { open: boolean }) => ReactNode) | undefined;
}

export type TreeSelectContentProps = TreeSelectContentOwnProps &
  Omit<PopoverContentProps, keyof TreeSelectContentOwnProps | "children" | "padding">;

const searchSelector = "[data-slot=search-field-input]";
const stopSelector = "[role=treeitem][tabindex='0']";

/** The popup with the search and the tree. It is as wide as the field, but at least 16rem. */
export const TreeSelectContent = forwardRef<HTMLDivElement, TreeSelectContentProps>(
  function TreeSelectContent(
    { searchable = true, renderLabel, className, ...props },
    forwardedRef,
  ) {
    const { title } = useTreeSelect("TreeSelectContent");
    const panel = useRef<HTMLDivElement>(null);
    const ref = useMergedRefs(panel, forwardedRef);
    return (
      <PickerContent
        ref={ref}
        size="trigger"
        padding="none"
        aria-label={title.label}
        aria-labelledby={title.labelledBy}
        // Under a finger the keyboard would cover half of the tree unasked.
        initialFocus={(type) =>
          (type !== "touch" &&
            panel.current?.querySelector<HTMLElement>(
              searchable ? searchSelector : stopSelector,
            )) ||
          panel.current
        }
        className={mergeClassName(
          "min-w-[min(16rem,var(--available-width))] overflow-hidden",
          className,
        )}
        {...props}
      >
        <Tree searchable={searchable} renderLabel={renderLabel} />
      </PickerContent>
    );
  },
);

/** So many matches are shown at most: a single letter is in every other name. */
const MOST = 100;
/** With more rows than this, only those in view are in the page. */
const LONG = 200;
const rowHeight: Record<FieldSize, number> = { sm: 28, md: 32, lg: 40 };

const idOf = (option: OptionNode) => option.value;
const labelOf = (option: OptionNode) => option.label;

function Tree({
  searchable,
  renderLabel,
}: Pick<TreeSelectContentOwnProps, "searchable" | "renderLabel">) {
  const state = useTreeSelect("TreeSelectContent");
  const { options, index, words, size, chosen, tops, multiple, linked, onlyLeaves } = state;
  const { open, setOpen, choose, load, title } = state;
  const id = useId();
  const { announce, region } = useAnnounce();
  const search = useRef<HTMLInputElement>(null);
  const scroller = useRef<HTMLDivElement>(null);

  // ---- The search. It has open branches of its own, so that the others are as before after it.

  const [query, setQuery] = useState("");
  const asked = query.trim();
  const found = useMemo(
    () => (asked ? searchOptions(options, asked, MOST) : null),
    [options, asked],
  );
  const [view, setView] = useState<{ asked: string; found: typeof found; open: readonly string[] }>(
    { asked: "", found: null, open: nothing },
  );
  if (view.found !== found) {
    // A branch that was loaded meanwhile stays open.
    const before = view.asked === asked ? view.open : nothing;
    setView({ asked, found, open: [...new Set([...before, ...(found?.expanded ?? nothing)])] });
  }
  const visible = found?.visible;
  const { nodes, childrenOf } = useMemo(() => {
    const seen = (list: readonly OptionNode[] | undefined) =>
      visible ? list?.filter((option) => visible.has(option.value)) : list;
    return {
      nodes: seen(options) ?? noOptions,
      childrenOf: (option: OptionNode) => seen(option.children),
    };
  }, [options, visible]);

  // ---- The tree. Its choices are our own: it only has to know where Tab and the keys begin.

  const selected = useMemo(() => [...chosen], [chosen]);
  const tree = useTree<OptionNode>({
    nodes,
    getId: idOf,
    getChildren: childrenOf,
    getLabel: labelOf,
    expanded: found ? view.open : open,
    onExpandedChange: (next) => (found ? setView({ ...view, open: next }) : setOpen(next)),
    selectionMode: multiple ? "multiple" : "single",
    selected,
    isDisabled: (option) => index.off.has(option.value),
    loadChildren:
      load &&
      ((option) =>
        load(option).catch((error: unknown) => {
          announce(words.loadFailed(option.label));
          throw error;
        })),
  });
  const { rows } = tree;
  const states = useMemo(() => (linked ? statesOf(index, chosen) : null), [linked, index, chosen]);
  const canChoose = (row: UseTreeRow<OptionNode>) =>
    !row.isDisabled && !(onlyLeaves && row.hasChildren);

  const act = useStableCallback((value: string) => {
    const row = rows.find((one) => one.id === value);
    if (row && canChoose(row)) choose(value);
    else if (row?.hasChildren) tree.toggle(value);
  });
  const toggle = useStableCallback(tree.toggle);

  // ---- Which rows are drawn, and what is in view at first.

  const isLong = rows.length > LONG;
  const stop = rows.findIndex((row) => row.isTabStop);
  const virtual = useVirtualRows({
    count: isLong ? rows.length : 0,
    getKey: (at) => rows[at]?.id ?? at,
    estimate: rowHeight[size],
    scroller,
    keep: stop < 0 ? [] : [stop],
  });

  useIsomorphicLayoutEffect(() => {
    const way = tops.flatMap((one) => index.pathOf(one).slice(0, -1).map(idOf));
    const next = new Set([...open, ...way]);
    if (next.size > open.length) setOpen([...next]);
    // Only as it opens: whoever closes a branch later wants it closed.
  }, []);
  const isPlaced = useRef(tops.length === 0);
  useIsomorphicLayoutEffect(() => {
    const box = scroller.current;
    if (isPlaced.current || !box || stop < 0 || rows[stop]?.id !== tops[0]) return;
    isPlaced.current = true;
    if (isLong) {
      virtual.scrollToIndex(stop, { align: "center" });
      return;
    }
    // Not scrollIntoView: the popup has no place yet, and the page would go there.
    const row = box.querySelector<HTMLElement>(stopSelector);
    if (row) box.scrollTop = row.offsetTop - (box.clientHeight - row.offsetHeight) / 2;
  });

  // ---- The keys.

  const onSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || (event.key !== "ArrowDown" && event.key !== "Enter")) {
      return;
    }
    // Enter would send the form that the field belongs to.
    event.preventDefault();
    const first = found && rows.find((row) => found.matches.has(row.id) && canChoose(row));
    const target = first ?? rows[stop] ?? rows[0];
    if (target) tree.reveal(target.id, { focus: true });
  };
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const { key } = event;
    const at = rows.findIndex((row) => row.id === (event.target as HTMLElement).dataset.treeRow);
    const row = rows[at];
    const isPlain = !event.ctrlKey && !event.metaKey && !event.altKey;
    if (row && isPlain && !event.nativeEvent.isComposing) {
      if (key === "Enter" || key === " ") {
        event.preventDefault();
        if (!event.repeat) act(row.id);
        return;
      }
      if (searchable && at === 0 && key === "ArrowUp") {
        event.preventDefault();
        search.current?.focus();
        return;
      }
      // Whoever types goes on with the search. The letter itself lands there too.
      if (searchable && (key === "Backspace" || (key.length === 1 && key !== "*"))) {
        search.current?.focus();
        return;
      }
    }
    tree.treeProps.onKeyDown(event);
  };

  const hasArrows = index.rows.some(({ hasChildren }) => hasChildren);
  const draw = (
    row: UseTreeRow<OptionNode>,
    measure?: (element: Element | null) => void,
    gap = 0,
  ) => (
    <Row
      key={row.id}
      option={row.node}
      level={row.level}
      position={row.position}
      setSize={row.setSize}
      open={row.hasChildren ? row.isOpen : undefined}
      isStop={row.isTabStop}
      isDisabled={row.isDisabled}
      isLoading={row.isLoading}
      hasFailed={row.error !== undefined}
      isFaint={found ? !found.matches.has(row.id) : false}
      mark={onlyLeaves && row.hasChildren ? "none" : multiple ? "box" : "tick"}
      checked={states?.get(row.id) ?? chosen.has(row.id)}
      hasArrows={hasArrows}
      size={size}
      words={words}
      renderLabel={renderLabel}
      act={act}
      toggle={toggle}
      measure={measure}
      gap={gap}
    />
  );

  let message: ReactNode = null;
  if (rows.length === 0) {
    if (state.loading) message = <Spinner label={words.loading} />;
    else message = found ? words.noMatch : words.empty;
  } else if (found && found.count > MOST) message = words.more(MOST, found.count);

  return (
    <>
      {searchable && (
        // A Field of its own: the label and the error of the one around are the tree's.
        <BaseField.Root data-slot="tree-select-search" className="shrink-0">
          <SearchField
            ref={search}
            aria-label={words.search}
            placeholder={words.search}
            aria-controls={rows.length > 0 ? `${id}-tree` : undefined}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            size={size}
            variant="plain"
            value={query}
            onValueChange={setQuery}
            onKeyDown={onSearchKeyDown}
            loading={state.loading && rows.length > 0}
            loadingLabel={words.loading}
            resultText={found ? (found.count > 0 ? words.found(found.count) : words.noMatch) : ""}
            className={cn(
              // The line below it says that the letters go in here.
              "rounded-none border-0 border-border border-b-(length:--glowyx-line,1px) bg-transparent shadow-none",
              "focus-within:border-ring focus-within:ring-0 forced-colors:focus-within:border-[Highlight]",
            )}
          />
        </BaseField.Root>
      )}
      <div
        ref={scroller}
        data-slot="tree-select-scroller"
        className="@container relative max-h-(--glowyx-tree-select-list-height,--spacing(80)) min-h-0 shrink overflow-y-auto overscroll-contain p-(--glowyx-pad-popup,--spacing(1)) [scrollbar-color:var(--input)_transparent]"
      >
        {rows.length > 0 && (
          <div
            {...tree.treeProps}
            role="tree"
            id={`${id}-tree`}
            data-slot="tree-select-tree"
            aria-label={title.label}
            aria-labelledby={title.labelledBy}
            onKeyDown={onKeyDown}
            className="group/tree-select-tree"
            style={
              isLong ? { paddingTop: virtual.before, paddingBottom: virtual.after } : undefined
            }
          >
            {isLong
              ? virtual.items.map(({ index: at, measure, gap }) => {
                  const row = rows[at];
                  return row && draw(row, measure, gap);
                })
              : rows.map((row) => draw(row))}
          </div>
        )}
        {message && (
          <p
            data-slot="tree-select-message"
            className={cn(
              "flex justify-center px-2 text-center text-muted-foreground wrap-anywhere",
              rows.length > 0 ? "py-1.5 text-xs" : "py-6 text-sm",
            )}
          >
            {message}
          </p>
        )}
      </div>
      {region}
    </>
  );
}

const rowClasses = {
  base: [
    "relative flex cursor-(--glowyx-cursor-choice,default) select-none items-center gap-2 rounded-(--glowyx-radius-item,--theme(--radius-sm)) py-1 pe-2 wrap-anywhere",
    // Behind some levels the way in stops, or the names would have no room left.
    "ps-[calc(min(var(--glowyx-tree-select-depth),var(--glowyx-tree-select-most))*var(--glowyx-tree-select-indent,1rem)+0.25rem)] [--glowyx-tree-select-most:2] @min-[12rem]:[--glowyx-tree-select-most:4] @xs:[--glowyx-tree-select-most:8]",
    "hover:bg-muted focus-visible:bg-muted focus-visible:outline-hidden focus-visible:-outline-offset-2",
    "focus-visible:inset-ring-(length:--glowyx-ring-width,3px) focus-visible:inset-ring-ring",
    "data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:hover:bg-transparent",
    // Lines down from each branch above, while somebody is at the tree.
    "before:pointer-events-none before:absolute before:inset-y-0 before:start-4 before:opacity-0 before:transition-opacity before:duration-150 motion-reduce:before:transition-none rtl:before:-scale-x-100",
    "before:w-[calc(min(var(--glowyx-tree-select-depth),var(--glowyx-tree-select-most))*var(--glowyx-tree-select-indent,1rem))] before:bg-[repeating-linear-gradient(to_right,var(--border)_0_1px,transparent_1px_var(--glowyx-tree-select-indent,1rem))]",
    "group-hover/tree-select-tree:before:opacity-100 group-has-focus-visible/tree-select-tree:before:opacity-100",
  ].join(" "),
  size: { sm: "min-h-7", md: "min-h-8", lg: "min-h-10" } satisfies Record<FieldSize, string>,
  disabled: "opacity-50 forced-colors:text-[GrayText] forced-colors:opacity-100",
};

interface RowProps {
  option: OptionNode;
  level: number;
  position: number;
  setSize: number;
  /** `undefined` for one with nothing below it. */
  open: boolean | undefined;
  isStop: boolean;
  isDisabled: boolean;
  isLoading: boolean;
  hasFailed: boolean;
  /** Only on the way to what was found, or below it. */
  isFaint: boolean;
  mark: "box" | "tick" | "none";
  checked: CheckState;
  hasArrows: boolean;
  size: FieldSize;
  words: TreeSelectLabels;
  renderLabel: TreeSelectContentOwnProps["renderLabel"];
  act: (value: string) => void;
  toggle: (value: string) => void;
  measure: ((element: Element | null) => void) | undefined;
  gap: number;
}

/** One option. It is drawn again only when something of its own has changed. */
const Row = memo(function Row({
  option,
  level,
  position,
  setSize,
  open,
  isStop,
  isDisabled,
  isLoading,
  hasFailed,
  isFaint,
  mark,
  checked,
  hasArrows,
  size,
  words,
  renderLabel,
  act,
  toggle,
  measure,
  gap,
}: RowProps) {
  const { value, label } = option;
  /** For the mouse alone: the keys have Right and Left. */
  const opens =
    open === undefined
      ? {}
      : {
          onClick: (event: MouseEvent) => {
            event.preventDefault();
            toggle(value);
          },
        };
  const isOn = checked === true;
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the tree around it hears the keys
    <div
      ref={measure}
      role="treeitem"
      tabIndex={isStop ? 0 : -1}
      data-slot="tree-select-item"
      data-tree-row={value}
      aria-level={level}
      aria-posinset={position}
      aria-setsize={setSize}
      aria-expanded={open}
      aria-selected={mark === "tick" && (isOn || !isDisabled) ? isOn : undefined}
      aria-checked={mark === "box" ? checked : undefined}
      aria-disabled={isDisabled || undefined}
      aria-busy={isLoading || undefined}
      data-selected={mark === "tick" && isOn ? "" : undefined}
      data-disabled={isDisabled ? "" : undefined}
      onClick={(event) => {
        if (!event.defaultPrevented) act(value);
      }}
      style={
        { "--glowyx-tree-select-depth": level - 1, marginTop: gap || undefined } as CSSProperties
      }
      className={cn(rowClasses.base, rowClasses.size[size], fieldClasses.text[size])}
    >
      {hasArrows && (
        <span
          {...opens}
          aria-hidden="true"
          data-slot="tree-select-arrow"
          className="-me-1 flex size-6 shrink-0 items-center justify-center rounded-sm text-muted-foreground"
        >
          {isLoading ? (
            <Spinner label="" className="size-3.5" />
          ) : (
            open !== undefined && (
              <ChevronRightIcon
                data-slot="tree-select-chevron"
                className={cn(
                  "size-4 transition-transform duration-120 motion-reduce:transition-none",
                  open ? "rotate-90" : "rtl:rotate-180",
                )}
              />
            )
          )}
        </span>
      )}
      {mark === "box" && (
        <span
          aria-hidden="true"
          data-slot="tree-select-box"
          data-checked={checked === false ? undefined : ""}
          className={cn(choiceClasses.mark.square, isDisabled && rowClasses.disabled)}
        >
          {checked === "mixed" ? <MinusIcon /> : isOn && <CheckIcon />}
        </span>
      )}
      <span
        data-slot="tree-select-label"
        className={cn(
          "min-w-0 flex-1",
          isFaint && "text-muted-foreground",
          isDisabled && rowClasses.disabled,
        )}
      >
        {renderLabel ? renderLabel(option, { open: open === true }) : label}
      </span>
      {hasFailed && (
        <span
          {...opens}
          data-slot="tree-select-retry"
          className="shrink-0 text-destructive text-xs underline underline-offset-2"
        >
          {words.retry}
        </span>
      )}
      {level > 3 && (
        // Where the way in has stopped. Screen readers are told the level anyhow.
        <span
          aria-hidden="true"
          data-slot="tree-select-level"
          className={cn(
            "shrink-0 text-muted-foreground text-xs tabular-nums",
            level < 6 && "@min-[12rem]:hidden",
            level < 10 && "@xs:hidden",
          )}
        >
          {level}
        </span>
      )}
      {mark === "tick" && isOn && (
        <CheckIcon aria-hidden="true" data-slot="tree-select-tick" className="size-4 shrink-0" />
      )}
    </div>
  );
});
