"use client";

import { useDirection } from "@base-ui/react/direction-provider";
import { Field as BaseField } from "@base-ui/react/field";
import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import { CheckIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  createContext,
  type ForwardedRef,
  forwardRef,
  isValidElement,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { choiceClasses } from "../../lib/choice-styles.js";
import { fieldClasses } from "../../lib/field-styles.js";
import { findText } from "../../lib/find-text.js";
import { letterOf } from "../../lib/key-letter.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { unwrapElement } from "../../lib/unwrap-element.js";
import { FormValue } from "./form-value.js";
import { SearchField, type SearchFieldProps } from "./search-field.js";

/** `false` for one, `true` for several, `"extended"` for several the way a file manager does it. */
export type ListboxMultiple = boolean | "extended";
/** What shows that an item is chosen. */
export type ListboxMark = "tick" | "checkbox" | "fill";
type Size = "sm" | "md" | "lg";

/** One value or `null`, or with `multiple` a list of them. */
export type ListboxValue<Value, Multiple extends ListboxMultiple> = Multiple extends
  | true
  | "extended"
  ? Value[]
  : Value | null;

/** What changed the choice, and the event it came from. */
export interface ListboxChangeDetails {
  reason: "item-press" | "keyboard";
  event: Event;
}

export interface ListboxOwnProps<Value, Multiple extends ListboxMultiple = false> {
  /** The items, or groups of them. */
  children?: ReactNode | undefined;
  /** What is chosen, when you keep it yourself. */
  value?: ListboxValue<Value, Multiple> | undefined;
  /** What is chosen at the start, and after a reset of the form. Default `null`, or `[]`. */
  defaultValue?: ListboxValue<Value, Multiple> | undefined;
  /** Runs when people choose something else. */
  onValueChange?:
    | ((value: ListboxValue<Value, Multiple>, details: ListboxChangeDetails) => void)
    | undefined;
  /**
   * Whether several can be chosen. With `true` each press adds or takes away one. With `"extended"` a
   * click chooses that one alone, Ctrl or Command adds, and Shift takes all in between. Default `false`.
   */
  multiple?: Multiple | undefined;
  /** Runs when somebody opens an item: on Enter, and on a double click. Without it Enter chooses. */
  onItemAction?: ((value: Value, details: { event: Event }) => void) | undefined;
  /** Whether the arrow keys choose as they move, when only one can be chosen. Default `false`. */
  selectOnFocus?: boolean | undefined;
  /** Whether pressing the only chosen one takes the choice back. Default `false`. */
  clearable?: boolean | undefined;
  /** Says which item a value belongs to. Set it for objects, such as `(a, b) => a.id === b.id`. */
  isItemEqualToValue?: ((item: Value, value: Value) => boolean) | undefined;
  /** What the form gets for a value. Default: the text itself, or an object's `value`. */
  itemToStringValue?: ((value: Value) => string) | undefined;
  /** Default `"vertical"`. */
  orientation?: "vertical" | "horizontal" | undefined;
  /** `"outline"` is a box like that of an input. `"plain"` has none, for a side panel. */
  variant?: "outline" | "plain" | undefined;
  /** The rows have 32, 36 or 40px. Default `"md"`. */
  size?: Size | undefined;
  /**
   * What shows that an item is chosen. Default a tick, with `multiple` a checkbox, and with
   * `"extended"` a fill. A horizontal list has no checkboxes.
   */
  mark?: ListboxMark | undefined;
  /** How high it gets before it scrolls. `"none"` leaves it to what is around it. Default `"20rem"`. */
  maxHeight?: number | string | undefined;
  /** A `ListboxSearch`. It stands above the items. */
  search?: ReactNode | undefined;
  /** What is typed in the search, when you keep it yourself. */
  query?: string | undefined;
  /** Default `""`. */
  defaultQuery?: string | undefined;
  onQueryChange?: ((query: string) => void) | undefined;
  /** Whether an item shows for what is typed. `null` shows all, for a server that searches. */
  filter?: ((label: string, query: string) => boolean) | null | undefined;
  /** What stands there without any item. Default a `ListboxEmpty`. */
  empty?: ReactNode | undefined;
  /** The name in the form's data. Each chosen value is sent by itself. */
  name?: string | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** Whether something has to be chosen. Default `false`. */
  required?: boolean | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
  /** It can be read and is sent, but not changed. Default `false`. */
  readOnly?: boolean | undefined;
  /** What screen readers read about the keys of `"extended"`. */
  keysLabel?: string | undefined;
  /** What screen readers hear after a range or all were chosen. Default `"5 selected"`. */
  selectedLabel?: ((count: number) => string) | undefined;
  /** Styles the box around the list. */
  className?: string | undefined;
}

export type ListboxProps<Value = unknown, Multiple extends ListboxMultiple = false> = Omit<
  ComponentPropsWithoutRef<"div">,
  keyof ListboxOwnProps<Value, Multiple> | "role" | "tabIndex"
> &
  ListboxOwnProps<Value, Multiple>;

interface Option {
  id: string;
  element: HTMLElement;
  value: unknown;
  text: string;
  disabled: boolean;
}

interface State {
  /** The id of the option that the keys are at. */
  active: string | null;
  /** Whether to show it: people came by keyboard. */
  shown: boolean;
  count: number;
}

/** Outside React's state, so that an arrow key draws two rows again and not all of them. */
function makeStore() {
  let state: State = { active: null, shown: false, count: 0 };
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    set(change: Partial<State>) {
      const next = { ...state, ...change };
      if ((Object.keys(next) as (keyof State)[]).every((key) => next[key] === state[key])) return;
      state = next;
      for (const listener of listeners) listener();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
type Store = ReturnType<typeof makeStore>;

function useStore<T>({ get, subscribe }: Store, pick: (state: State) => T): T {
  const read = () => pick(get());
  return useSyncExternalStore(subscribe, read, read);
}

interface ListboxState {
  store: Store;
  size: Size;
  mark: ListboxMark;
  horizontal: boolean;
  listId: string;
  query: string;
  setQuery: (query: string) => void;
  matches: (text: string) => boolean;
  isSelected: (value: unknown) => boolean;
  register: (option: Option) => () => void;
  onSearchKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
}
const ListboxContext = createContext<ListboxState | null>(null);
const DisabledContext = createContext(false);
const GroupContext = createContext<string | undefined>(undefined);
const SelectedContext = createContext(false);

function useListbox(): ListboxState {
  const listbox = useContext(ListboxContext);
  if (!listbox) throw new Error("The parts of a Listbox go inside a <Listbox>.");
  return listbox;
}

/** The words in what an item shows. Those a component of yours draws can't be seen from here. */
function textOf(given: ReactNode): string {
  const node = unwrapElement(given);
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  return isValidElement<{ children?: ReactNode }>(node) ? textOf(node.props.children) : "";
}

function toText(value: unknown): string {
  if (typeof value !== "object" || value === null) return String(value);
  return "value" in value ? String(value.value) : JSON.stringify(value);
}

const hasEveryWord = (label: string, query: string) =>
  query
    .trim()
    .split(/\s+/)
    .every((word) => !word || findText(label, word, { terms: "phrase", limit: 1 }).length > 0);

const beginsWith = (option: Option, typed: string) =>
  findText(option.text, typed, { terms: "phrase", limit: 1 })[0]?.start === 0;

/** The room around the rows, which comes into sight with the first and the last one. */
const PADDING = 4;
/** After this pause the next letter begins another word. */
const TYPING = 750;

/** Scrolls the list, and never the page. `center` puts it in the middle if it was out of sight. */
function reveal(list: HTMLElement, element: HTMLElement, center = false) {
  const outer = list.getBoundingClientRect();
  // A dialog that opens is scaled, and the list with it. Scrolling counts in unscaled pixels.
  const scale = outer.width / list.offsetWidth || 1;
  const inner = element.getBoundingClientRect();
  const before = element.previousElementSibling;
  // Up to the heading, and not only to the row under it.
  const top = before?.matches("[data-slot=listbox-group-label]")
    ? before.getBoundingClientRect().top
    : inner.top;
  const way = (start: number, end: number, view: number) => {
    const over = end + PADDING - view;
    if (start < PADDING) return start - PADDING - (center ? (view - (end - start)) / 2 : 0);
    if (over > 0) return Math.min(over + (center ? (view - (end - start)) / 2 : 0), start);
    return 0;
  };
  const y = (at: number) => (at - outer.top) / scale - list.clientTop;
  const x = (at: number) => (at - outer.left) / scale - list.clientLeft;
  list.scrollTop += way(y(top), y(inner.bottom), list.clientHeight);
  list.scrollLeft += way(x(inner.left), x(inner.right), list.clientWidth);
}

const frames = {
  outline: [fieldClasses.box, fieldClasses.area, fieldClasses.frameStates],
  plain: [
    "w-full min-w-0 rounded-md text-foreground",
    fieldClasses.frameStates,
    // No box, so a click puts no ring around the panel. The keys do.
    "focus-within:ring-0 has-[[role=listbox]:focus-visible]:ring-(length:--glowyx-ring-width,3px)",
  ],
};

const defaultKeys =
  "Shift with the arrow keys chooses several. Control with the arrow keys moves without choosing, and Space adds or takes away.";

function ListboxRoot(
  {
    children,
    value: valueProp,
    defaultValue,
    onValueChange,
    multiple = false,
    onItemAction,
    selectOnFocus = false,
    clearable = false,
    isItemEqualToValue = Object.is,
    itemToStringValue = toText,
    orientation = "vertical",
    variant = "outline",
    size = "md",
    mark: markProp,
    maxHeight = "20rem",
    search,
    query: queryProp,
    defaultQuery = "",
    onQueryChange,
    filter = hasEveryWord,
    empty = <ListboxEmpty />,
    name,
    form,
    required,
    disabled,
    readOnly = false,
    keysLabel = defaultKeys,
    selectedLabel = (count) => `${count.toLocaleString("en-US")} selected`,
    className,
    style,
    id: idProp,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": ariaDescribedBy,
    "aria-invalid": ariaInvalid,
    ...props
  }: ListboxProps<unknown, ListboxMultiple>,
  forwardedRef: ForwardedRef<HTMLDivElement>,
) {
  const ownId = useId();
  const listId = idProp ?? ownId;
  const horizontal = orientation === "horizontal";
  const extended = multiple === "extended";
  const usual: ListboxMark = extended ? "fill" : multiple ? "checkbox" : "tick";
  const mark = horizontal && (markProp ?? usual) === "checkbox" ? "tick" : (markProp ?? usual);

  const list = useRef<HTMLDivElement>(null);
  const listRef = useMergedRefs(list, forwardedRef);
  const { key, ref: resetRef } = useFormReset<HTMLDivElement>();
  const [current, setCurrent] = useResetValue<unknown>(
    key,
    valueProp,
    defaultValue ?? (multiple ? [] : null),
  );
  const [query, setOwnQuery] = useResetValue(key, queryProp, defaultQuery);
  const selected = useMemo<readonly unknown[]>(() => {
    if (multiple) return Array.isArray(current) ? current : [];
    return current === null ? [] : [current];
  }, [multiple, current]);
  const rtl = useDirection() === "rtl";
  const { announce, region } = useAnnounce();

  const [store] = useState(makeStore);
  const [registry] = useState(() => new Map<string, Option>());
  const active = useStore(store, (state) => state.active);
  /** What the active option was and stood between, once it has gone. */
  const lost = useRef<{ value: unknown; next: string[]; before: string[] } | null>(null);
  /** Where a range begins, and what was chosen besides it. */
  const anchor = useRef<{ value: unknown; base: readonly unknown[] } | null>(null);
  /** The choice as people left it here. */
  const left = useRef<readonly unknown[]>([]);
  /** Whether the last key took a range too. */
  const ranging = useRef(false);
  /** What presses the list now: `"mouse"`, `"touch"` or `"pen"`. */
  const pointer = useRef("");
  const typed = useRef({ text: "", at: 0 });

  const equal = (item: unknown, other: unknown) => isItemEqualToValue(item, other);
  const has = (values: readonly unknown[], value: unknown) =>
    values.some((each) => equal(value, each));
  /** In the order of the page, whatever order they came in. */
  const readOptions = () =>
    [...(list.current?.querySelectorAll("[role=option]") ?? [])].flatMap(
      ({ id }) => registry.get(id) ?? [],
    );
  // A native fieldset disables too.
  const isOff = () => list.current?.matches("[aria-disabled=true],fieldset:disabled *") !== false;

  /**
   * After options came or went. The focus stays with its option, or goes to the one beside it. For what
   * a server finds it goes to the first, which is what Enter takes.
   */
  const settle = useStableCallback(() => {
    const now = store.get();
    let next = now.active;
    if (next !== null && !registry.has(next)) {
      const { value, next: after = [], before = [] } = lost.current ?? {};
      const usable = (id: string) => registry.get(id)?.disabled === false;
      next =
        readOptions().find((option) => equal(option.value, value))?.id ??
        after.find(usable) ??
        before.find(usable) ??
        null;
      const element = next && registry.get(next)?.element;
      if (element && list.current && now.shown) reveal(list.current, element);
    }
    lost.current = null;
    if (next === null && query.trim()) {
      next = readOptions().find((option) => !option.disabled)?.id ?? null;
    }
    store.set({ active: next, count: registry.size });
  });
  const register = useStableCallback((option: Option) => {
    registry.set(option.id, option);
    queueMicrotask(settle);
    return () => {
      if (store.get().active === option.id && list.current) {
        const order = [...list.current.querySelectorAll("[role=option]")].map(({ id }) => id);
        const at = order.indexOf(option.id);
        lost.current = {
          value: option.value,
          next: order.slice(at + 1),
          before: order.slice(0, Math.max(at, 0)).reverse(),
        };
      }
      registry.delete(option.id);
      // It may be back at once: another value, or React's strict mode.
      queueMicrotask(settle);
    };
  });

  // The rows are in the page by now, so nothing has to wait for the microtask.
  useIsomorphicLayoutEffect(settle);
  // Only what is chosen when the list appears.
  useIsomorphicLayoutEffect(() => {
    const chosen = readOptions().find((option) => has(selected, option.value));
    if (chosen && list.current) reveal(list.current, chosen.element, true);
  }, []);
  // Another query is another list. Its first match is what Enter takes.
  const seen = useRef(query);
  useIsomorphicLayoutEffect(() => {
    if (seen.current === query) return;
    seen.current = query;
    const first = query.trim() && readOptions().find((option) => !option.disabled);
    const element = list.current;
    const root = element?.getRootNode() as Document | ShadowRoot | undefined;
    const isHere = root?.activeElement?.getAttribute("aria-controls") === listId;
    store.set({ active: first ? first.id : null, shown: isHere });
    if (element) element.scrollTop = 0;
  }, [query]);

  const commit = (
    next: readonly unknown[],
    reason: ListboxChangeDetails["reason"],
    { nativeEvent }: { nativeEvent: Event },
  ) => {
    if (readOnly) return;
    left.current = next;
    if (next.length === selected.length && next.every((value, i) => equal(value, selected[i]))) {
      return;
    }
    const value = multiple ? [...next] : (next[0] ?? null);
    setCurrent(value);
    onValueChange?.(value, { reason, event: nativeEvent });
  };
  type Reason = ListboxChangeDetails["reason"];
  type Cause = KeyboardEvent<HTMLElement> | MouseEvent<HTMLElement>;
  /** This one alone. */
  const choose = ({ value }: Option, reason: Reason, event: Cause) => {
    anchor.current = { value, base: [] };
    commit([value], reason, event);
  };
  const toggle = ({ value }: Option, reason: Reason, event: Cause) => {
    const isChosen = has(selected, value);
    if (!multiple) {
      if (!isChosen) commit([value], reason, event);
      else if (clearable) commit([], reason, event);
      return;
    }
    const next = isChosen ? selected.filter((each) => !equal(value, each)) : [...selected, value];
    anchor.current = { value, base: next };
    commit(next, reason, event);
  };
  /** All from the anchor to this one, or from `start` if there is no anchor. */
  const takeRange = (start: Option, end: Option, reason: Reason, event: Cause) => {
    // Emptied or reset by the page since: what was chosen before must not come back with the range.
    const isOurs =
      selected.length === left.current.length && selected.every((each) => has(left.current, each));
    if (!isOurs) anchor.current = null;
    anchor.current ??= { value: start.value, base: extended ? [] : selected };
    const { value, base } = anchor.current;
    const options = readOptions();
    const to = options.indexOf(end);
    const found = options.findIndex((option) => equal(option.value, value));
    const from = found < 0 ? to : found;
    const kept = extended && !(event.ctrlKey || event.metaKey) ? [] : base;
    const next = [...kept];
    for (const option of options.slice(Math.min(from, to), Math.max(from, to) + 1)) {
      if (!option.disabled && !has(next, option.value)) next.push(option.value);
    }
    commit(next, reason, event);
    if (!readOnly) announce(selectedLabel(next.length));
  };

  const show = (option: Option) => {
    store.set({ active: option.id, shown: true });
    if (list.current) reveal(list.current, option.element);
  };

  /** The keys, in the list or in the search. In the search the letters and their arrows are the text's. */
  const handleKeyDown = (event: KeyboardEvent<HTMLElement>, inSearch: boolean) => {
    const { key: pressed, shiftKey, nativeEvent } = event;
    // Safari ends a composed word before it sends the key that ended it, which only 229 tells.
    if (event.defaultPrevented || nativeEvent.isComposing || nativeEvent.keyCode === 229) return;
    if (event.altKey || isOff()) return;
    pointer.current = "";
    const options = readOptions();
    const usable = options.filter((option) => !option.disabled);
    const at = options.findIndex((option) => option.id === active);
    const now = options[at];
    const command = event.ctrlKey || event.metaKey;

    const goTo = (target: Option | undefined, takesRange = shiftKey) => {
      event.preventDefault();
      if (!target) return;
      show(target);
      const isRange = Boolean(multiple) && takesRange;
      if (isRange) {
        // Checkboxes: people went somewhere else since, and mean from there.
        if (!extended && !ranging.current) anchor.current = null;
        takeRange(now ?? target, target, "keyboard", event);
      } else if (!inSearch && !command && (extended || (!multiple && selectOnFocus))) {
        choose(target, "keyboard", event);
      }
      ranging.current = isRange;
    };
    const after = () => options.slice(at + 1).find((option) => !option.disabled);
    const before = () =>
      options
        .slice(0, at < 0 ? undefined : at)
        .reverse()
        .find((option) => !option.disabled);
    /** One less than fits, so that a row people know stays in sight. */
    const page = () => {
      const height = now?.element.offsetHeight ?? 0;
      return Math.max(1, Math.floor((list.current?.clientHeight ?? 0) / height || 10) - 1);
    };
    const usableAt = Math.max(0, now ? usable.indexOf(now) : 0);

    const isAcross = horizontal && !inSearch;
    const forward = isAcross ? (rtl ? "ArrowLeft" : "ArrowRight") : "ArrowDown";
    const back = isAcross ? (rtl ? "ArrowRight" : "ArrowLeft") : "ArrowUp";
    if (pressed === forward) return goTo(after());
    if (pressed === back) return goTo(before());
    if (pressed === "PageDown") return goTo(usable[Math.min(usable.length - 1, usableAt + page())]);
    if (pressed === "PageUp") return goTo(usable[Math.max(0, usableAt - page())]);
    if (pressed === "Enter") {
      // Never the form's, which it would send while people choose.
      event.preventDefault();
      if (!now || now.disabled || event.repeat) return;
      if (onItemAction) onItemAction(now.value, { event: nativeEvent });
      else if (extended && !inSearch && !command) choose(now, "keyboard", event);
      else toggle(now, "keyboard", event);
      return;
    }
    if (inSearch) return;
    if (pressed === "Home") return goTo(usable[0]);
    if (pressed === "End") return goTo(usable[usable.length - 1]);

    const { timeStamp } = event;
    const isTyping = typed.current.text !== "" && timeStamp - typed.current.at < TYPING;
    if (pressed === " " && !(isTyping && !command)) {
      event.preventDefault();
      if (!now || now.disabled || event.repeat) return;
      if (multiple && shiftKey) takeRange(now, now, "keyboard", event);
      else toggle(now, "keyboard", event);
      return;
    }
    if (command) {
      if (letterOf(event) !== "a" || !multiple || shiftKey) return;
      event.preventDefault();
      const rest = usable.map(({ value }) => value).filter((value) => !has(selected, value));
      commit([...selected, ...rest], "keyboard", event);
      if (!readOnly) announce(selectedLabel(selected.length + rest.length));
      return;
    }
    if ([...pressed].length !== 1) return;
    event.preventDefault();
    const text = (isTyping ? typed.current.text : "") + pressed;
    typed.current = { text, at: timeStamp };
    const from = now ? usableAt : 0;
    /** All of them, from the active one on, or from the next one. */
    const round = (skip: number) => [...usable.slice(from + skip), ...usable.slice(0, from + skip)];
    const letters = [...text.toLowerCase()];
    const isRepeated = letters.every((letter) => letter === letters[0]);
    const found =
      (letters.length > 1 && round(0).find((option) => beginsWith(option, text))) ||
      // The same letter again goes to the next one with it.
      (isRepeated && round(now ? 1 : 0).find((option) => beginsWith(option, pressed)));
    if (found) goTo(found, false);
  };

  const optionAt = (target: EventTarget) => {
    const element = (target as Element).closest("[role=option]");
    const option = element ? registry.get(element.id) : undefined;
    return option?.disabled || isOff() ? undefined : option;
  };
  const handlers: ComponentPropsWithoutRef<"div"> = {
    onKeyDown: (event) => handleKeyDown(event, false),
    onPointerDown: ({ pointerType }) => {
      pointer.current = pointerType || "mouse";
      store.set({ shown: false });
    },
    onClick: (event) => {
      // A finger has no Ctrl, and a screen reader's press has no pointer at all.
      const adds =
        event.ctrlKey || event.metaKey || pointer.current === "touch" || event.detail === 0;
      pointer.current = "";
      const option = event.defaultPrevented ? undefined : optionAt(event.target);
      if (!option) return;
      const last = active === null ? undefined : registry.get(active);
      store.set({ active: option.id });
      if (list.current) reveal(list.current, option.element);
      ranging.current = false;
      if (multiple && event.shiftKey) takeRange(last ?? option, option, "item-press", event);
      else if (extended && !adds) choose(option, "item-press", event);
      else toggle(option, "item-press", event);
    },
    onDoubleClick: (event) => {
      const option = event.defaultPrevented ? undefined : optionAt(event.target);
      if (option) onItemAction?.(option.value, { event: event.nativeEvent });
    },
    onFocus: () => {
      // The press says itself where it goes.
      if (pointer.current) return;
      const usable = readOptions().filter((option) => !option.disabled);
      const last = usable.find((option) => option.id === active);
      const chosen = usable.filter((option) => has(selected, option.value));
      const target = last && chosen.includes(last) ? last : (chosen[0] ?? last ?? usable[0]);
      if (target) show(target);
    },
  };

  const matches = useMemo(
    () => (text: string) => !filter || !query.trim() || filter(text, query),
    [filter, query],
  );
  const setQuery = useStableCallback((next: string) => {
    setOwnQuery(next);
    onQueryChange?.(next);
  });
  const onSearchKeyDown = useStableCallback((event: KeyboardEvent<HTMLElement>) =>
    handleKeyDown(event, true),
  );
  const context = useMemo<ListboxState>(
    () => ({
      store,
      size,
      mark,
      horizontal,
      listId,
      query,
      setQuery,
      matches,
      isSelected: (value) => selected.some((each) => isItemEqualToValue(value, each)),
      register,
      onSearchKeyDown,
    }),
    [
      store,
      size,
      mark,
      horizontal,
      listId,
      query,
      setQuery,
      matches,
      selected,
      isItemEqualToValue,
      register,
      onSearchKeyDown,
    ],
  );
  const values = selected.map(itemToStringValue);

  return (
    <ListboxContext.Provider value={context}>
      <div
        data-slot="listbox"
        data-variant={variant}
        data-size={size}
        data-orientation={orientation}
        data-readonly={readOnly ? "" : undefined}
        className={cn("group/listbox relative flex flex-col", frames[variant], className)}
        style={style}
      >
        <FormValue
          value={multiple ? values : (values[0] ?? null)}
          name={name}
          form={form}
          required={required}
          disabled={disabled}
          readOnly={readOnly}
          focusRef={list}
        >
          {(field) => (
            // biome-ignore lint/a11y/noStaticElementInteractions: it only hears the focus come and go
            <div
              ref={resetRef}
              data-slot="listbox-body"
              // Said here and not by a `group-has-` at the message: for each option that comes or goes
              // Safari would look through the whole page for whoever asks, and stand still at 2,000.
              className="flex min-h-0 flex-1 flex-col has-[[role=option]]:[--glowyx-listbox-nothing:none]"
              onFocus={field.onFocus}
              onBlur={(event) => {
                field.onBlur(event);
                // From the search into the list is the same press.
                if (!event.currentTarget.contains(event.relatedTarget)) pointer.current = "";
                store.set({ shown: false });
              }}
            >
              <DisabledContext.Provider value={field.disabled}>
                {search}
                <div
                  {...mergeProps<"div">(handlers, props as object)}
                  ref={listRef}
                  id={listId}
                  data-slot="listbox-list"
                  role="listbox"
                  tabIndex={field.disabled ? undefined : 0}
                  aria-label={ariaLabel}
                  aria-labelledby={
                    ariaLabelledBy ?? (ariaLabel ? undefined : field["aria-labelledby"])
                  }
                  aria-describedby={
                    [ariaDescribedBy, field["aria-describedby"], extended && `${ownId}-keys`]
                      .filter(Boolean)
                      .join(" ") || undefined
                  }
                  aria-activedescendant={active ?? undefined}
                  aria-multiselectable={multiple ? true : undefined}
                  aria-orientation={orientation}
                  aria-invalid={field["aria-invalid"] ?? ariaInvalid}
                  aria-required={field["aria-required"]}
                  aria-disabled={field.disabled || undefined}
                  aria-readonly={readOnly || undefined}
                  style={{ maxHeight: horizontal ? undefined : maxHeight }}
                  className={cn(
                    "relative min-h-0 flex-auto p-1 focus-visible:outline-hidden",
                    // Sideways, a swipe at the end would else be the browser's Back. Downwards the
                    // page has to go on, or a list that fits would hold the wheel for nothing.
                    horizontal
                      ? "flex gap-1 overflow-x-auto overscroll-x-contain"
                      : "overflow-y-auto",
                    // Only the message then.
                    "not-has-[[role=option]]:p-0",
                  )}
                >
                  {children}
                </div>
                <div
                  data-slot="listbox-nothing"
                  // Without `flex` beside it, which would win and show the message under every list.
                  className="flex-col [display:var(--glowyx-listbox-nothing,flex)]"
                >
                  {empty}
                </div>
              </DisabledContext.Provider>
            </div>
          )}
        </FormValue>
        {extended && (
          <span id={`${ownId}-keys`} hidden>
            {keysLabel}
          </span>
        )}
        {region}
      </div>
    </ListboxContext.Provider>
  );
}

/**
 * One signature for a list of values and one for a single value: only then does TypeScript find out
 * `Value` from `value`. The last is for a `multiple` that isn't known before the page runs.
 */
interface ListboxComponent {
  <Value>(
    props: ListboxProps<Value, true | "extended"> & {
      multiple: true | "extended";
    } & RefAttributes<HTMLDivElement>,
  ): ReactElement;
  <Value>(props: ListboxProps<Value, false> & RefAttributes<HTMLDivElement>): ReactElement;
  <Value, Multiple extends ListboxMultiple>(
    props: ListboxProps<Value, Multiple> & RefAttributes<HTMLDivElement>,
  ): ReactElement;
}

/**
 * A list that is always open, to choose one or several from. `className` styles the box around it;
 * `ref` and every other prop go to the list. It needs a name: a FieldLabel, or an `aria-label`.
 */
export const Listbox = forwardRef(ListboxRoot) as unknown as ListboxComponent;

export interface ListboxItemOwnProps {
  /** What is chosen with it: a text, a number or an object. */
  value: unknown;
  /** Its name in words, for typing and the search. Set it when a component of yours draws the text. */
  label?: string | undefined;
  /** A picture before the text. Screen readers pass it. */
  icon?: ReactNode | undefined;
  /** A second line in smaller text. */
  description?: ReactNode | undefined;
  /** The keys pass it, and it can't be chosen. Default `false`. */
  disabled?: boolean | undefined;
  /** What shows that it is chosen. Default a `ListboxItemIndicator`; `null` for none. */
  indicator?: ReactNode | undefined;
}
export type ListboxItemProps = Omit<PartProps<"div">, keyof ListboxItemOwnProps | "role"> &
  ListboxItemOwnProps;

// Text and padding make the height, so that an icon stands beside the first line of several.
const itemSizes: Record<Size, string> = {
  sm: "py-1.5 text-[0.8125rem]/5",
  md: "py-2 text-sm/5",
  lg: "py-2 text-base/6",
};

const itemClasses = [
  "relative flex cursor-default select-none items-start gap-2 rounded-sm px-2 text-start wrap-anywhere",
  "[@media(hover:hover)]:[&:where(:hover:not([aria-disabled=true]))]:bg-muted",
  "data-highlighted:bg-muted data-highlighted:inset-ring data-highlighted:inset-ring-input",
  "aria-disabled:opacity-50 forced-colors:aria-disabled:text-[GrayText] forced-colors:aria-disabled:opacity-100",
  // Forced colours paint over the fill and draw no ring.
  "forced-colors:data-highlighted:outline-2 forced-colors:data-highlighted:-outline-offset-2 forced-colors:data-highlighted:outline-[Highlight]",
].join(" ");

const fillClasses = [
  "data-selected:bg-[color-mix(in_oklab,var(--primary)_14%,var(--background))]",
  "data-selected:data-highlighted:inset-ring-primary",
  // The tint is faint, so a line says it too.
  "data-selected:before:absolute data-selected:before:rounded-full data-selected:before:bg-primary forced-colors:before:hidden",
  "forced-colors:data-selected:bg-[Highlight] forced-colors:data-selected:text-[HighlightText] forced-colors:data-selected:forced-color-adjust-none",
  "forced-colors:data-selected:**:text-inherit forced-colors:data-selected:data-highlighted:outline-[CanvasText]",
].join(" ");

/** One of the choices. Text only: nobody can reach a button or a link in it with the keys. */
export const ListboxItem = forwardRef<HTMLElement, ListboxItemProps>(
  function ListboxItem(props, ref) {
    const { matches } = useListbox();
    const text = props.label ?? textOf(props.children);
    return matches(text) ? <Row {...props} label={text} ref={ref} /> : null;
  },
);

const Row = forwardRef<HTMLElement, ListboxItemProps & { label: string }>(function Row(
  { value, label, icon, description, disabled = false, indicator, children, id: idProp, ...props },
  forwardedRef,
) {
  const { store, size, mark, horizontal, isSelected, register } = useListbox();
  const ownId = useId();
  const id = idProp ?? ownId;
  const element = useRef<HTMLElement>(null);
  const ref = useMergedRefs(element, forwardedRef);
  const isHighlighted = useStore(store, (state) => state.shown && state.active === id);
  const selected = isSelected(value);
  const isDescribed = description !== undefined && description !== null && description !== false;

  useIsomorphicLayoutEffect(() => {
    if (!element.current) return;
    return register({ id, element: element.current, value, text: label, disabled });
  }, [register, id, value, label, disabled]);

  const shown =
    indicator === undefined ? mark === "fill" ? null : <ListboxItemIndicator /> : indicator;
  const isFirst = mark === "checkbox";
  const row = usePart(
    "div",
    "listbox-item",
    cn(
      itemClasses,
      itemSizes[size],
      horizontal && "shrink-0 whitespace-nowrap",
      shown && !isFirst && "pe-8",
      mark === "fill" && [
        fillClasses,
        horizontal
          ? "data-selected:before:inset-x-2.5 data-selected:before:bottom-0 data-selected:before:h-0.5"
          : "data-selected:before:inset-y-2.5 data-selected:before:start-0 data-selected:before:w-0.75",
      ],
    ),
    {
      ...props,
      children: (
        <>
          {isFirst && shown}
          {icon && (
            <span
              aria-hidden="true"
              data-slot="listbox-item-icon"
              className="flex h-lh shrink-0 items-center text-muted-foreground [:where(&)>:where(svg)]:size-4"
            >
              {icon}
            </span>
          )}
          <span data-slot="listbox-item-body" className="flex min-w-0 flex-1 flex-col">
            <span data-slot="listbox-item-text">{children}</span>
            {isDescribed && (
              <>
                {/* For the ear: the two are one name. */ " "}
                <span
                  data-slot="listbox-item-description"
                  className="text-muted-foreground text-xs"
                >
                  {description}
                </span>
              </>
            )}
          </span>
          {!isFirst && shown}
        </>
      ),
    },
    ref,
    {
      id,
      role: "option",
      "aria-selected": selected,
      "aria-disabled": disabled || undefined,
      "data-selected": selected ? "" : undefined,
      "data-highlighted": isHighlighted ? "" : undefined,
      "data-disabled": disabled ? "" : undefined,
    },
  );
  return <SelectedContext.Provider value={selected}>{row}</SelectedContext.Provider>;
});

export type ListboxItemIndicatorProps = PartProps<"span">;

/** The tick or the checkbox of an item. Give it to `indicator` with another icon in it. */
export const ListboxItemIndicator = forwardRef<HTMLElement, ListboxItemIndicatorProps>(
  function ListboxItemIndicator({ children = <CheckIcon />, ...props }, ref) {
    const { mark } = useListbox();
    const selected = useContext(SelectedContext);
    return usePart(
      "span",
      "listbox-item-indicator",
      mark === "checkbox"
        ? cn(choiceClasses.mark.square, "mt-[calc((1lh-1rem)/2)]")
        : "absolute end-2 flex h-lh w-4 items-center justify-center [:where(&)>:where(svg)]:size-4",
      { ...props, children: selected ? children : null },
      ref,
      { "aria-hidden": true },
    );
  },
);

export type ListboxGroupProps = PartProps<"div">;

/** Items that belong together, named by the ListboxGroupLabel in it. It goes when the search hides them all. */
export const ListboxGroup = forwardRef<HTMLElement, ListboxGroupProps>(
  function ListboxGroup(props, ref) {
    const { horizontal } = useListbox();
    const labelId = useId();
    const group = usePart(
      "div",
      "listbox-group",
      cn(
        "not-has-[[role=option]]:hidden",
        horizontal ? "flex shrink-0 items-center gap-1" : "not-first:mt-1",
      ),
      props,
      ref,
      { role: "group", "aria-labelledby": props["aria-label"] ? undefined : labelId },
    );
    return <GroupContext.Provider value={labelId}>{group}</GroupContext.Provider>;
  },
);

export type ListboxGroupLabelProps = PartProps<"div">;

/** The heading of a group. Put it first. */
export const ListboxGroupLabel = forwardRef<HTMLElement, ListboxGroupLabelProps>(
  function ListboxGroupLabel(props, ref) {
    const { horizontal } = useListbox();
    return usePart(
      "div",
      "listbox-group-label",
      cn(popupClasses.groupLabel, horizontal ? "whitespace-nowrap" : "wrap-break-word"),
      props,
      ref,
      { id: useContext(GroupContext), role: "presentation" },
    );
  },
);

export type ListboxEmptyProps = PartProps<"div">;

/** What stands in the list when it has no items. For `empty`. Default the words "No results". */
export const ListboxEmpty = forwardRef<HTMLElement, ListboxEmptyProps>(function ListboxEmpty(
  { children = "No results", ...props },
  ref,
) {
  return usePart(
    "div",
    "listbox-empty",
    "wrap-break-word px-3 py-6 text-center text-muted-foreground text-sm",
    { ...props, children },
    ref,
  );
});

export interface ListboxSearchOwnProps {
  /** What screen readers hear once typing rests. Default `"12 results"`, or `"No results"`. */
  resultsLabel?: ((count: number) => string) | undefined;
}
export type ListboxSearchProps = ListboxSearchOwnProps &
  Omit<
    SearchFieldProps,
    "value" | "defaultValue" | "onValueChange" | "resultText" | "variant" | "size" | "name"
  >;

const defaultResults = (count: number) => {
  if (count === 0) return "No results";
  return count === 1 ? "1 result" : `${count.toLocaleString("en-US")} results`;
};

/**
 * A search field for `search`. The items show that have every word of it. The arrow keys move in the
 * list from here, and Enter chooses. What is typed is the Listbox's `query`.
 */
export const ListboxSearch = forwardRef<HTMLInputElement, ListboxSearchProps>(
  function ListboxSearch({ resultsLabel = defaultResults, className, disabled, ...props }, ref) {
    const { store, size, listId, query, setQuery, onSearchKeyDown } = useListbox();
    const isOff = useContext(DisabledContext);
    const active = useStore(store, (state) => state.active);
    const count = useStore(store, (state) => state.count);
    return (
      // A Field of its own: the label and the error around the Listbox are the list's.
      <BaseField.Root data-slot="listbox-search" className="flex shrink-0 flex-col">
        <SearchField
          aria-label={props["aria-labelledby"] ? undefined : "Search"}
          role="combobox"
          aria-expanded="true"
          aria-autocomplete="list"
          aria-controls={listId}
          aria-activedescendant={active ?? undefined}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          {...(mergeProps<"input">({ onKeyDown: onSearchKeyDown }, props as object) as object)}
          ref={ref}
          size={size}
          variant="outline"
          value={query}
          onValueChange={setQuery}
          disabled={disabled || isOff}
          resultText={query.trim() ? resultsLabel(count) : ""}
          className={cn(
            // The box around both dims them together.
            "has-[input:disabled]:opacity-100",
            // In a box its frame would be a second one, so there is only the line under it.
            "group-data-[variant=outline]/listbox:rounded-none group-data-[variant=outline]/listbox:border-0 group-data-[variant=outline]/listbox:border-b group-data-[variant=outline]/listbox:bg-transparent group-data-[variant=outline]/listbox:shadow-none group-data-[variant=outline]/listbox:focus-within:border-border group-data-[variant=outline]/listbox:focus-within:ring-0",
            className,
          )}
        />
      </BaseField.Root>
    );
  },
);
