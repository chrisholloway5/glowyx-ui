"use client";

import { Fieldset as BaseFieldset } from "@base-ui/react/fieldset";
import { cn } from "cn";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  GripVerticalIcon,
  PlusIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import {
  type CSSProperties,
  createContext,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  type RefCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { FormNamesContext } from "../../hooks/form-names-context.js";
import { useAnnounce } from "../../hooks/use-announce.js";
import {
  type DragOrderLabels,
  moveItem,
  moveMessages,
  type UseDragOrderReturn,
  useDragOrder,
} from "../../hooks/use-drag-order.js";
import { useFormReset } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { fieldName } from "../../lib/form-data.js";
import { labelClasses } from "../../lib/label-classes.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { tabbableIn } from "../../lib/tabbable.js";
import { Button, type ButtonProps } from "./button.js";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "./menu.js";

/** All words that a Repeater writes. `item` is what `itemLabel` calls it, such as "Guest 2". */
export interface RepeaterLabels extends DragOrderLabels {
  remove: (item: string) => string;
  /** In the place of an item that was removed, and said to screen readers. */
  removed: (item: string) => string;
  undo: string;
  /** Said once an item is back. */
  returned: (item: string) => string;
  added: (item: string) => string;
  /** Names the two buttons of `order="buttons"`. */
  moveUp: (item: string) => string;
  moveDown: (item: string) => string;
  /** Why no more can be removed. */
  atLeast: (min: number) => string;
  /** Why no more can be added. */
  atMost: (max: number) => string;
}

const defaultLabels: RepeaterLabels = {
  ...moveMessages,
  remove: (item) => `Remove ${item}`,
  removed: (item) => `${item} removed`,
  undo: "Undo",
  returned: (item) => `${item} is back`,
  added: (item) => `${item} added`,
  moveUp: (item) => `Move ${item} up`,
  moveDown: (item) => `Move ${item} down`,
  atLeast: (min) => `At least ${min}`,
  atMost: (max) => `${max} at most`,
};

/** What happened to the list. */
export interface RepeaterChange {
  reason: "add" | "remove" | "undo" | "move" | "update";
  /** The item's place in the new list, or the one it had before it was removed. */
  index: number;
  /** The place it had before a move. */
  from?: number | undefined;
}

/** What the function that draws an item gets beside the item. */
export interface RepeaterTools<T> {
  /** Stays with the item, wherever it moves. */
  id: string;
  /** The item's place, from 0. */
  index: number;
  /**
   * The name of a field: `name("email")` is "guests[1].email", and `name()` is "guests[1]" for an
   * item that is one field. `undefined` without a `name` on the Repeater, and in a removed item.
   */
  name: (field?: string) => string | undefined;
  /** Changes the item in the value: some of its fields, or all of it with a function. An item that is a text takes a new text. */
  update: (next: Partial<T> | ((item: T) => T)) => void;
  remove: () => void;
  /** Puts another item right behind this one. */
  insert: (item: T) => void;
}

export interface RepeaterOwnProps<T> {
  /** Draws an item: a `RepeaterItem` with its fields. */
  children: (item: T, tools: RepeaterTools<T>) => ReactNode;
  /** Makes a new, empty item. */
  createItem: () => T;
  /** The items. Use it with `onValueChange`. */
  value?: readonly T[] | undefined;
  /** The items at the start, and after a form's reset. */
  defaultValue?: readonly T[] | undefined;
  /** Called with the new list when one is added, removed, moved, brought back or updated. Text that people type in a field of its own isn't in here. */
  onValueChange?: ((value: T[], change: RepeaterChange) => void) | undefined;
  /** What tells an item from the others, such as its id. Needed where `value` holds copies of the items. */
  getKey?: ((item: T) => string | number) | undefined;
  /** The name of the list in the form's data, such as `"guests"`. */
  name?: string | undefined;
  /** Writes the name of a field in another way. The default is `guests[1].email`. */
  nameFormat?: ((name: string, number: number, field: string | undefined) => string) | undefined;
  /** What an item is called: `"Guest"` gives "Guest 1" and so on. Default `"Item"`. */
  itemLabel?: string | ((item: T, index: number) => string) | undefined;
  /** Fewer can't be left. An uncontrolled list starts with as many. Default `0`. */
  min?: number | undefined;
  /** More can't be added. */
  max?: number | undefined;
  /**
   * How people change the order: not at all, with two buttons, or with a handle that can be dragged,
   * takes the arrow keys with Alt, and opens a menu. Default `"fixed"`.
   */
  order?: "fixed" | "buttons" | "handle" | undefined;
  /** An item is a card, or a line of fields, which becomes a card where it is narrow. Default `"card"`. */
  layout?: "card" | "row" | undefined;
  /** How wide the fields of a row are: a number for a share, a text for a width, such as `[2, 1, "6rem"]`. Default: all the same. */
  columns?: readonly (number | string)[] | undefined;
  /** The space in it, and the size of its buttons. Give the fields the same. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** On the button that adds an item. Default `"Add"`. */
  addLabel?: ReactNode | undefined;
  /** Shown while there is no item. */
  empty?: ReactNode | undefined;
  /** What stands below the items. Default is a `RepeaterAdd`. */
  footer?: ReactNode | undefined;
  /** How long a removed item can be brought back, in ms. `0` removes it at once. Default `8000`. */
  undoTime?: number | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<RepeaterLabels> | undefined;
}

export type RepeaterProps<T> = Omit<
  PartProps<"div">,
  "children" | "defaultValue" | "onChange" | keyof RepeaterOwnProps<T>
> &
  RepeaterOwnProps<T>;

// ---- The items, and what belongs to them.

interface Slot<T> {
  /** Stays with the item, whatever its place. */
  key: string;
  item: T;
  /** The number in the names of its fields. */
  number?: number | undefined;
  /** There once it was removed, as long as it can come back: what it was then. */
  gone?: { label: string; index: number } | undefined;
}

interface Store<T> {
  slots: readonly Slot<T>[];
  /** How many keys were given away. */
  count: number;
  /** Whether errors may wait for the names as they are, so that nobody gets another number. */
  held: boolean;
}

const isLive = (slot: Slot<unknown>) => slot.gone === undefined;

/**
 * Numbers the items by their place, or with `held` only those that have no number yet. Else the error
 * that a server found for the third would show at the fourth, once the third is gone.
 */
function numbered<T>(slots: readonly Slot<T>[], held: boolean): Slot<T>[] {
  let next = held ? 1 + Math.max(-1, ...slots.map(({ number }) => number ?? -1)) : 0;
  return slots.map((slot) => {
    if (slot.gone || (held && slot.number !== undefined)) return slot;
    const number = next++;
    return number === slot.number ? slot : { ...slot, number };
  });
}

/** The items in a new order or number, each with the removed ones that stood behind it. */
function withGone<T>(live: readonly Slot<T>[], slots: readonly Slot<T>[]): Slot<T>[] {
  const behind = new Map<string | undefined, Slot<T>[]>();
  let last: string | undefined;
  for (const slot of slots) {
    if (slot.gone) behind.set(last, [...(behind.get(last) ?? []), slot]);
    else last = slot.key;
  }
  return [
    ...(behind.get(undefined) ?? []),
    ...live.flatMap((slot) => [slot, ...(behind.get(slot.key) ?? [])]),
  ];
}

/** Takes over a list from outside. An item keeps its slot, and with it what people have typed there. */
function adopt<T>(
  store: Store<T>,
  items: readonly T[],
  getKey: ((item: T) => string | number) | undefined,
): Store<T> {
  const live = store.slots.filter(isLive);
  if (items.length === live.length && items.every((item, i) => Object.is(item, live[i]?.item))) {
    return store;
  }
  const left = new Set(live);
  const take = (slot: Slot<T> | undefined) => (slot && left.delete(slot) ? slot : undefined);
  const known = items.map((item) =>
    take(
      live.find(
        (slot) =>
          left.has(slot) &&
          (getKey ? getKey(slot.item) === getKey(item) : Object.is(slot.item, item)),
      ),
    ),
  );
  let { count } = store;
  const slots = items.map((item, i) => {
    // Without a key, one that was changed is known by its place.
    const slot = known[i] ?? (getKey ? undefined : take(live[i]));
    return slot ? { ...slot, item } : { key: String(count++), item };
  });
  return { ...store, slots: numbered(withGone(slots, store.slots), store.held), count };
}

/** What has to follow a change, once it is on the page. */
interface After {
  say?: string | undefined;
  /** What takes the focus: the first of these that is there. */
  focus?: readonly string[] | undefined;
  /** The item that has just come, to fade in. */
  fresh?: string | undefined;
  /** What an item was called before it moved. */
  moved?: { key: string; label: string } | undefined;
}

interface State<T> {
  store: Store<T>;
  after?: After | undefined;
  /** What an owner was asked for. It counts once his `value` says the same. */
  asked?: Pick<State<T>, "store" | "after"> | undefined;
}

const itemsIn = <T,>({ slots }: Store<T>): T[] => slots.filter(isLive).map(({ item }) => item);

const WRONG = "[aria-invalid=true],[data-invalid]";

/** A second click in quick succession lands on what has taken the place of the button. */
const isDouble = (event: { detail: number }) => event.detail > 1;

// ---- What the parts know.

interface Engine {
  layout: "card" | "row";
  size: "sm" | "md" | "lg";
  order: "fixed" | "buttons" | "handle";
  columns: readonly (number | string)[] | undefined;
  words: RepeaterLabels;
  min: number;
  max: number;
  /** How many items there are. */
  count: number;
  disabled: boolean;
  addLabel: ReactNode;
  undoTime: number;
  drag: UseDragOrderReturn;
  fresh: string | undefined;
  /** Remembers an element under a name, to give it the focus later. */
  mark: (name: string) => RefCallback<HTMLElement>;
  add: (createItem?: () => unknown) => void;
  /** `pressed` says that people did it with our button: Safari gives no focus to one that was clicked. */
  remove: (key: string, pressed?: boolean) => void;
  undo: (key: string) => void;
  forget: (key: string) => void;
}

interface Place {
  engine: Engine;
  id: string;
  index: number;
  label: string;
  gone: boolean;
}

const EngineContext = createContext<Engine | null>(null);
const PlaceContext = createContext<Place | null>(null);

const sizes = {
  sm: {
    gap: "gap-(--glowyx-repeater-gap,--spacing(3))",
    pad: "p-(--glowyx-repeater-pad,--spacing(3))",
    row: "@3xs/repeater:gap-2",
    icon: "icon-sm",
  },
  md: {
    gap: "gap-(--glowyx-repeater-gap,--spacing(4))",
    pad: "p-(--glowyx-repeater-pad,--spacing(4))",
    row: "@3xs/repeater:gap-3",
    icon: "icon",
  },
  lg: {
    gap: "gap-(--glowyx-repeater-gap,--spacing(5))",
    pad: "p-(--glowyx-repeater-pad,--spacing(5))",
    row: "@3xs/repeater:gap-4",
    icon: "icon-lg",
  },
} as const;

/** From so many rem on a row is one line: room for its buttons, and for each of its fields. */
const wide = (fields: number) => 6 + fields * 10;

function RepeaterWithRef<T>(
  {
    children,
    createItem,
    value,
    defaultValue,
    onValueChange,
    getKey,
    name,
    nameFormat = (list, number, field) =>
      fieldName(field === undefined ? [list, number] : [list, number, field]),
    itemLabel = "Item",
    min = 0,
    max = Number.POSITIVE_INFINITY,
    order = "fixed",
    layout = "card",
    columns,
    size = "md",
    addLabel = "Add",
    empty,
    footer,
    undoTime = 8000,
    disabled = false,
    labels,
    ...props
  }: RepeaterProps<T>,
  forwardedRef: ForwardedRef<HTMLDivElement>,
) {
  const words: RepeaterLabels = { ...defaultLabels, ...labels };
  const root = useRef<HTMLDivElement>(null);
  const { key: resets, ref } = useFormReset(useMergedRefs(forwardedRef, root));
  const { announce, region } = useAnnounce();
  const names = useContext(FormNamesContext);

  const start = (count: number): Store<T> => {
    const items = [...(value ?? defaultValue ?? [])];
    while (value === undefined && items.length < min) items.push(createItem());
    const slots = items.map((item, number) => ({ key: String(count + number), item, number }));
    return { slots, count: count + items.length, held: false };
  };
  const [state, setState] = useState<State<T>>(() => ({ store: start(0) }));
  const [seen, setSeen] = useState(resets);

  // What the owner says counts at once, and what he was asked for only when he says it too.
  let next = state;
  if (seen !== resets) {
    setSeen(resets);
    next = value === undefined ? { store: start(state.store.count) } : state;
  }
  if (value !== undefined) {
    const { asked } = next;
    const agreed =
      asked !== undefined &&
      value.length === itemsIn(asked.store).length &&
      itemsIn(asked.store).every((item, i) => {
        const other = value[i] as T;
        return Object.is(item, other) || (getKey !== undefined && getKey(item) === getKey(other));
      });
    const store = adopt(agreed ? asked.store : next.store, value, getKey);
    if (agreed && store !== next.store) next = { store, after: asked.after };
    else if (store !== next.store) next = { store };
  }
  if (next !== state) setState(next);

  const { store, after } = next;
  const live = store.slots.filter(isLive);
  const labelOf = (item: T, index: number) =>
    typeof itemLabel === "function" ? itemLabel(item, index) : `${itemLabel} ${index + 1}`;

  // ---- Changes.

  /** The parts that may get the focus, by their names. */
  const [marks] = useState(() => new Map<string, HTMLElement>());
  const mark = (id: string) => (element: HTMLElement | null) => {
    if (element) marks.set(id, element);
    else marks.delete(id);
  };

  // Two changes in one event: the second starts where the first ended.
  const latest = useRef<State<T>>({ store, after });
  useIsomorphicLayoutEffect(() => {
    latest.current = { store, after };
  });
  const change = (
    slots: Slot<T>[],
    details: RepeaterChange,
    /** Without it, what a change before it in the same event wants still follows. */
    then: After | undefined = latest.current.after,
  ) => {
    const { count, held: waits } = latest.current.store;
    const held = waits || Boolean(root.current?.querySelector(WRONG));
    const changed = {
      store: { slots: numbered(slots, held), count: count + 1, held },
      after: then,
    };
    latest.current = changed;
    setState((last) => (value === undefined ? changed : { ...last, asked: changed }));
    onValueChange?.(itemsIn(changed.store), details);
  };
  /** Puts an item behind another, or at the end. */
  const put = useStableCallback((item: T, behind?: string) => {
    const { slots, count } = latest.current.store;
    const all = slots.filter(isLive);
    const index = behind === undefined ? all.length : all.findIndex((s) => s.key === behind) + 1;
    if (disabled || all.length >= max) return;
    const key = String(count);
    change(
      withGone([...all.slice(0, index), { key, item }, ...all.slice(index)], slots),
      { reason: "add", index },
      {
        say: words.added(labelOf(item, index)),
        focus: [`fields:${key}`, `remove:${key}`],
        fresh: key,
      },
    );
  });
  const remove = useStableCallback((key: string, pressed?: boolean) => {
    const { slots } = latest.current.store;
    const all = slots.filter(isLive);
    const index = all.findIndex((slot) => slot.key === key);
    const slot = all[index];
    if (!slot || disabled || all.length <= min) return;
    const gone = { label: labelOf(slot.item, index), index };
    // Whoever is busy elsewhere stays there.
    const element = marks.get(`item:${key}`);
    const left = pressed || element?.contains((element.getRootNode() as Document).activeElement);
    change(
      undoTime > 0
        ? slots.map((s) => (s === slot ? { ...s, gone } : s))
        : slots.filter((s) => s !== slot),
      { reason: "remove", index },
      {
        say: words.removed(gone.label),
        focus: left
          ? [...all.slice(index + 1), ...all.slice(0, index).reverse()]
              .map((s) => `remove:${s.key}`)
              .concat("add")
          : undefined,
      },
    );
  });
  const undo = useStableCallback((key: string) => {
    const { slots } = latest.current.store;
    const all = slots.filter(isLive);
    const slot = slots.find((s) => s.key === key);
    if (!slot?.gone || disabled || all.length >= max) return;
    // Its old number, for the error that may wait there, unless somebody else has it by now.
    const taken = all.some(({ number }) => number === slot.number);
    const back = { ...slot, gone: undefined, number: taken ? undefined : slot.number };
    const returned = slots.map((s) => (s === slot ? back : s));
    const index = returned.filter(isLive).indexOf(back);
    change(
      returned,
      { reason: "undo", index },
      { say: words.returned(labelOf(slot.item, index)), focus: [`fields:${key}`, `remove:${key}`] },
    );
  });
  const update = useStableCallback((key: string, to: Partial<T> | ((item: T) => T)) => {
    const { slots } = latest.current.store;
    const index = slots.filter(isLive).findIndex((slot) => slot.key === key);
    if (index < 0) return;
    const updated = (item: T): T => {
      if (typeof to === "function") return to(item);
      // An item may be a text or a number, which has no fields.
      return typeof item === "object" && item !== null ? { ...item, ...to } : (to as T);
    };
    change(
      slots.map((slot) => (slot.key === key ? { ...slot, item: updated(slot.item) } : slot)),
      { reason: "update", index },
    );
  });
  const move = useStableCallback((key: string, from: number, to: number) => {
    const { slots } = latest.current.store;
    const all = slots.filter(isLive);
    const slot = all[from];
    if (slot?.key !== key) return;
    change(
      withGone(moveItem(all, from, to), slots),
      { reason: "move", index: to, from },
      { moved: { key, label: labelOf(slot.item, from) } },
    );
  });

  const drag = useDragOrder({
    groups: [{ id: "items", items: live.map(({ key }) => key) }],
    itemLabel: (key) => {
      // After a move it still goes by the number that people know it by.
      if (after?.moved?.key === key) return after.moved.label;
      const index = live.findIndex((slot) => slot.key === key);
      return live[index] ? labelOf(live[index].item, index) : "";
    },
    disabled,
    labels: words,
    onMove: ({ item, from, to }) => move(item, from.index, to.index),
  });

  // ---- What follows a change.

  const followed = useRef(after);
  useIsomorphicLayoutEffect(() => {
    if (!after || followed.current === after) return;
    followed.current = after;
    if (after.say) announce(after.say);
    if (!after.focus) return;
    const targets = after.focus.map((id) => {
      const element = marks.get(id);
      return id.startsWith("fields:") && element ? tabbableIn(element)[0] : element;
    });
    // At last whatever there is, so that the focus isn't lost to the page.
    (targets.find(Boolean) ?? (root.current && tabbableIn(root.current)[0]))?.focus();
  }, [after, announce, marks]);

  /** Leaves out what was removed, and may give the items the numbers of their places. */
  const settle = useStableCallback((rename: boolean) => {
    const slots = rename ? numbered(live, false) : live;
    const same =
      slots.length === store.slots.length && slots.every((slot, i) => slot === store.slots[i]);
    if (same && !(rename && store.held)) return;
    const settled = { ...store, slots, held: store.held && !rename };
    latest.current = { store: settled };
    // Before the form is read, which comes right after this.
    flushSync(() => setState({ store: settled }));
  });
  useEffect(() => {
    const rename = () => settle(true);
    names?.add(rename);
    // From the window on, or from the shadow root, which it doesn't leave: before React hears of it,
    // also where React has the whole document. Whoever sends the form means it as it is now: a
    // removed item can't come back then, nor hold it up with an error that nobody can see.
    const tree = root.current?.getRootNode() as Document | ShadowRoot | undefined;
    const page = (tree as Document | undefined)?.defaultView ?? tree;
    const onSubmit = (event: Event) => {
      const form = event.target as HTMLFormElement;
      if (!root.current || !form.contains(root.current)) return;
      settle(false);
      // A Form says itself when it is time.
      if (!names && !form.querySelector(WRONG)) settle(true);
    };
    page?.addEventListener("submit", onSubmit, true);
    return () => {
      names?.delete(rename);
      page?.removeEventListener("submit", onSubmit, true);
    };
  }, [names, settle]);

  // ---- The look.

  const engine: Engine = {
    ...{ layout, size, order, columns, words, min, max, disabled, addLabel, undoTime, drag, mark },
    count: live.length,
    fresh: after?.fresh,
    add: (create) => put((create ?? createItem)() as T),
    remove,
    undo,
    forget: (key) => {
      setState((last) => ({
        ...last,
        store: { ...last.store, slots: last.store.slots.filter((slot) => slot.key !== key) },
      }));
    },
  };
  const fields = columns?.length ?? 2;
  const row = layout === "row";
  const { ref: listRef } = drag.groupProps("items");
  const list = (
    <ul
      ref={listRef}
      // biome-ignore lint/a11y/noRedundantRoles: Safari takes the role from a list without bullets
      role="list"
      data-slot="repeater-list"
      className={cn(
        "m-0 flex min-w-0 list-none flex-col p-0",
        sizes[size].gap,
        row && ["w-(--glowyx-repeater-list)", sizes[size].row],
      )}
    >
      {store.slots.map((slot) => {
        const index = slot.gone?.index ?? live.indexOf(slot);
        const label = slot.gone?.label ?? labelOf(slot.item, index);
        const place: Place = { engine, id: slot.key, index, label, gone: Boolean(slot.gone) };
        return (
          <PlaceContext.Provider key={slot.key} value={place}>
            {children(slot.item, {
              id: slot.key,
              index,
              name: (field) =>
                name === undefined || slot.gone || slot.number === undefined
                  ? undefined
                  : nameFormat(name, slot.number, field),
              update: (to) => update(slot.key, to),
              remove: () => remove(slot.key),
              insert: (item) => put(item, slot.key),
            })}
          </PlaceContext.Provider>
        );
      })}
    </ul>
  );

  return usePart(
    "div",
    "repeater",
    cn("flex w-full min-w-0 flex-col text-foreground", sizes[size].gap),
    {
      // A name makes a group of it.
      ...((props["aria-label"] || props["aria-labelledby"]) && { role: "group" }),
      ...props,
      children: (
        <EngineContext.Provider value={engine}>
          {store.slots.length > 0 &&
            (row ? (
              // Narrower than the list by as much as its fields need more room than a single one. So
              // one width, the 16rem of `@3xs`, tells for any number of them whether they fit in a line.
              <div
                data-slot="repeater-measure"
                className="@container/repeater w-(--glowyx-repeater-measure)"
                style={
                  {
                    "--glowyx-repeater-measure": `${(100 * wide(1)) / wide(fields)}%`,
                    "--glowyx-repeater-list": `${(100 * wide(fields)) / wide(1)}%`,
                  } as CSSProperties
                }
              >
                {list}
              </div>
            ) : (
              list
            ))}
          {store.slots.length === 0 && empty !== undefined && empty !== null && (
            <div data-slot="repeater-empty" className="text-muted-foreground text-sm">
              {empty}
            </div>
          )}
          {footer === undefined ? <RepeaterAdd /> : footer}
          {region}
          {drag.region}
        </EngineContext.Provider>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-layout": layout, "data-size": size, "data-disabled": disabled ? "" : undefined },
  );
}

/**
 * A group of fields that people fill in as often as they need: guests, links, the lines of an
 * invoice. An item keeps what was typed in it, its focus and its errors, whatever is removed or moved
 * around it. It draws the items with a function, each in a `RepeaterItem`.
 */
export const Repeater = forwardRef(RepeaterWithRef) as <T>(
  props: RepeaterProps<T> & RefAttributes<HTMLDivElement>,
) => ReactElement;

// ---- An item.

export interface RepeaterItemOwnProps {
  /** What stands above the fields. Default: what `itemLabel` says. `null` leaves it to screen readers. */
  title?: ReactNode | undefined;
  /** More buttons, before those that move and remove the item. */
  actions?: ReactNode | undefined;
  /** Whether people can remove it. Default `true`. */
  removable?: boolean | undefined;
}

export type RepeaterItemProps = Omit<PartProps<"li">, keyof RepeaterItemOwnProps> &
  RepeaterItemOwnProps;

const card =
  "rounded-(--glowyx-repeater-radius,var(--glowyx-radius-card,--theme(--radius-xl))) border-(length:--glowyx-line,1px) border-border bg-card text-card-foreground";

// One line of fields. The label, the control, the description and the error of every field have a
// line of the grid each, so that the controls and the buttons stand on one, whatever is above or below.
const line = {
  item: "@3xs/repeater:rounded-none @3xs/repeater:border-0 @3xs/repeater:bg-transparent @3xs/repeater:p-0",
  body: "@3xs/repeater:grid-rows-[repeat(4,auto)] @3xs/repeater:items-start @3xs/repeater:gap-y-0",
  title: "@3xs/repeater:sr-only",
  tools: "@3xs/repeater:row-start-2 @3xs/repeater:m-0",
  fields: [
    "@3xs/repeater:-col-end-2 @3xs/repeater:row-span-4 @3xs/repeater:row-start-1 @3xs/repeater:grid @3xs/repeater:grid-rows-subgrid @3xs/repeater:gap-x-2 @3xs/repeater:gap-y-0",
    "@3xs/repeater:*:row-start-2 @3xs/repeater:*:min-w-0 @3xs/repeater:*:self-center",
    "@3xs/repeater:[&>[data-slot=field]]:row-span-4 @3xs/repeater:[&>[data-slot=field]]:row-start-1 @3xs/repeater:[&>[data-slot=field]]:grid @3xs/repeater:[&>[data-slot=field]]:grid-rows-subgrid @3xs/repeater:[&>[data-slot=field]]:gap-0 @3xs/repeater:[&>[data-slot=field]]:self-stretch",
    "@3xs/repeater:[&>[data-slot=field]>*]:row-start-2",
    "@3xs/repeater:[&>[data-slot=field]>[data-slot=field-label]]:row-start-1 @3xs/repeater:[&>[data-slot=field]>[data-slot=field-label]]:mb-1.5",
    "@3xs/repeater:[&>[data-slot=field]>[data-slot=field-description]]:row-start-3 @3xs/repeater:[&>[data-slot=field]>[data-slot=field-description]]:mt-1.5",
    "@3xs/repeater:[&>[data-slot=field]>[data-slot=field-error]]:row-start-4 @3xs/repeater:[&>[data-slot=field]>[data-slot=field-error]]:mt-1.5",
  ].join(" "),
  /** Below the first item, whose labels stand above all of them. */
  unlabelled: "@3xs/repeater:[&>[data-slot=field]>[data-slot=field-label]]:sr-only",
};

const share = (column: number | string) =>
  typeof column === "number" ? `minmax(0,${column}fr)` : column;

/** One item of a `Repeater`, with its fields as children. */
export const RepeaterItem = forwardRef<HTMLLIElement, RepeaterItemProps>(function RepeaterItem(
  { title, actions, removable = true, children, ...props },
  forwardedRef,
) {
  const place = useContext(PlaceContext);
  if (!place) throw new Error("RepeaterItem must be inside Repeater.");
  const { engine, id, index, label, gone } = place;
  const { layout, size, order, words, drag, disabled, mark } = engine;
  const row = layout === "row";
  const { ref: dragRef, ...dragProps } = drag.itemProps(id);
  const ref = useMergedRefs<HTMLLIElement>(forwardedRef, dragRef, mark(`item:${id}`));
  const handled = order === "handle";
  const icon = row ? sizes[size].icon : size === "lg" ? "icon" : "icon-sm";
  const atLeast = engine.count <= engine.min;
  const step = (key: "back" | "forward", name: string, arrow: ReactNode) => {
    const move = drag.moves(id).find((choice) => choice.key === key);
    return (
      <Button
        type="button"
        variant="ghost"
        size={icon}
        data-slot={`repeater-${key}`}
        aria-label={name}
        disabled={disabled || !move}
        focusableWhenDisabled={!disabled}
        onClick={(event) => {
          const button = event.currentTarget;
          move?.run();
          // Its item has moved on the page, which costs it the focus.
          if (!button.contains(button.ownerDocument.activeElement)) {
            button.focus({ preventScroll: true });
          }
        }}
      >
        {arrow}
      </Button>
    );
  };

  const tools = (
    <div
      data-slot="repeater-item-actions"
      className={cn(
        "-my-1 -me-1.5 -col-end-1 row-start-1 flex shrink-0 items-center",
        row && line.tools,
      )}
    >
      {actions}
      {order === "buttons" && (
        <>
          {step("back", words.moveUp(label), <ArrowUpIcon aria-hidden="true" />)}
          {step("forward", words.moveDown(label), <ArrowDownIcon aria-hidden="true" />)}
        </>
      )}
      {removable ? (
        <Button
          ref={mark(`remove:${id}`)}
          type="button"
          variant="ghost"
          size={icon}
          data-slot="repeater-remove"
          aria-label={words.remove(label)}
          title={atLeast ? words.atLeast(engine.min) : undefined}
          disabled={disabled || atLeast}
          focusableWhenDisabled={!disabled}
          onClick={(event) => {
            if (!isDouble(event)) engine.remove(id, true);
          }}
        >
          {row ? <XIcon aria-hidden="true" /> : <Trash2Icon aria-hidden="true" />}
        </Button>
      ) : (
        // As wide as the button, so that the fields of all rows are.
        row && <Button aria-hidden="true" disabled size={icon} className="invisible" />
      )}
    </div>
  );

  return usePart(
    "li",
    "repeater-item",
    cn(
      "relative min-w-0",
      gone
        ? "flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-(--glowyx-repeater-radius,var(--glowyx-radius-card,--theme(--radius-xl))) border-(length:--glowyx-line,1px) border-border border-dashed py-1.5 ps-4 pe-1.5 text-muted-foreground text-sm"
        : [card, sizes[size].pad, row && line.item],
      "data-dragging:z-1 data-dragging:shadow-lg",
      engine.fresh === id &&
        "transition-opacity duration-150 starting:opacity-0 motion-reduce:transition-none",
    ),
    {
      ...props,
      children: (
        <>
          {gone && <Gone />}
          <BaseFieldset.Root
            data-slot="repeater-item-body"
            hidden={gone}
            disabled={disabled || gone}
            aria-label={title === null ? label : undefined}
            className={cn(
              "m-0 min-w-0 items-center gap-x-2 border-0 p-0",
              // The attribute alone hides nothing on a page without Tailwind's reset.
              gone ? "hidden" : "grid",
              handled ? "grid-cols-[auto_minmax(0,1fr)_auto]" : "grid-cols-[minmax(0,1fr)_auto]",
              size === "sm" ? "gap-y-2" : "gap-y-3",
              row && line.body,
            )}
          >
            {handled && <Handle />}
            {title !== null && (
              <BaseFieldset.Legend
                data-slot="repeater-item-title"
                className={cn(
                  labelClasses,
                  "row-start-1 min-w-0 font-semibold wrap-break-word",
                  handled && "col-start-2",
                  row && line.title,
                )}
              >
                {title ?? label}
              </BaseFieldset.Legend>
            )}
            {!row && tools}
            <div
              ref={mark(`fields:${id}`)}
              data-slot="repeater-item-fields"
              className={cn(
                "col-span-full row-start-2 flex min-w-0 flex-col",
                sizes[size].gap,
                row && [
                  line.fields,
                  handled ? "@3xs/repeater:col-start-2" : "@3xs/repeater:col-start-1",
                  engine.columns
                    ? "@3xs/repeater:grid-cols-(--glowyx-repeater-columns)"
                    : "@3xs/repeater:auto-cols-[minmax(0,1fr)] @3xs/repeater:grid-flow-col",
                  index > 0 && line.unlabelled,
                ],
              )}
              style={
                engine.columns &&
                ({
                  "--glowyx-repeater-columns": engine.columns.map(share).join(" "),
                } as CSSProperties)
              }
            >
              {children}
            </div>
            {row && tools}
          </BaseFieldset.Root>
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    gone ? { "data-gone": "" } : dragProps,
  );
});

/** Stands in the place of a removed item, as long as it can come back. */
function Gone() {
  const { engine, id, label } = useContext(PlaceContext) as Place;
  const { words, undoTime, forget } = engine;
  const text = useId();
  // Whoever is about to press Undo gets the time to do it.
  const [pointed, setPointed] = useState(false);
  const [focused, setFocused] = useState(false);
  const waits = pointed || focused;
  const over = useStableCallback(() => forget(id));
  useEffect(() => {
    if (waits) return;
    const timer = setTimeout(over, undoTime);
    return () => clearTimeout(timer);
  }, [waits, undoTime, over]);
  const full = engine.count >= engine.max;
  return (
    <>
      <span id={text} data-slot="repeater-removed" className="min-w-0 wrap-break-word">
        {words.removed(label)}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        data-slot="repeater-undo"
        className="text-foreground"
        aria-describedby={text}
        title={full ? words.atMost(engine.max) : undefined}
        disabled={engine.disabled || full}
        focusableWhenDisabled={full}
        onClick={(event) => {
          if (!isDouble(event)) engine.undo(id);
        }}
        onPointerEnter={() => setPointed(true)}
        onPointerLeave={() => setPointed(false)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      >
        {words.undo}
      </Button>
    </>
  );
}

/** The grip: dragging it moves the item, a press opens a menu with the places it can go to. */
function Handle() {
  const { engine, id, label } = useContext(PlaceContext) as Place;
  const { drag, words, disabled, layout, size } = engine;
  const { ref, ...props } = drag.handleProps(id);
  const moves = drag.moves(id);
  // An only item has nowhere to go. The grip stays, so that the fields don't jump with the second.
  const idle = moves.length === 0 && !disabled;
  return (
    <Menu
      onOpenChange={(open, details) => {
        if (open && idle) details.cancel();
      }}
    >
      <MenuTrigger
        ref={ref as RefCallback<HTMLButtonElement>}
        {...props}
        {...(idle && { "aria-disabled": true, onPointerDown: undefined })}
        data-slot="repeater-handle"
        aria-label={words.handle(label)}
        className={cn(
          "row-start-1 flex shrink-0 select-none items-center justify-center rounded-sm border-0 bg-transparent p-0 text-muted-foreground",
          "cursor-(--glowyx-cursor-drag,grab) transition-[color,background-color,opacity,box-shadow] duration-150 motion-reduce:transition-none",
          "hover:bg-muted hover:text-foreground data-popup-open:bg-muted data-popup-open:text-foreground",
          "focus-visible:text-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
          "disabled:cursor-default disabled:bg-transparent disabled:opacity-50 aria-disabled:cursor-default aria-disabled:bg-transparent aria-disabled:[&_svg]:opacity-50",
          "forced-colors:disabled:text-[GrayText] forced-colors:disabled:opacity-100 forced-colors:aria-disabled:text-[GrayText]",
          "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
          // In a card its dots stand right above the edge of the fields.
          size === "sm" ? "-ms-1 h-8 w-6" : "-ms-1.5 h-8 w-7",
          layout === "row" && [
            "@3xs/repeater:row-start-2 @3xs/repeater:ms-0",
            { sm: "@3xs/repeater:h-8", md: "@3xs/repeater:h-10", lg: "@3xs/repeater:h-11" }[size],
          ],
        )}
      >
        <GripVerticalIcon aria-hidden="true" />
      </MenuTrigger>
      <MenuContent align="start">
        {moves.map(({ key, label: text, run }) => (
          <MenuItem key={key} onClick={run}>
            {text}
          </MenuItem>
        ))}
      </MenuContent>
    </Menu>
  );
}

// ---- Adding one.

export interface RepeaterAddOwnProps {
  /** Makes the new item. Default: the `createItem` of its Repeater. For a second button that adds another kind. */
  createItem?: (() => unknown) | undefined;
}

export type RepeaterAddProps = Omit<ButtonProps, keyof RepeaterAddOwnProps> & RepeaterAddOwnProps;

/** The button that adds an item. Once there are as many as `max`, it says so. */
export const RepeaterAdd = forwardRef<HTMLElement, RepeaterAddProps>(function RepeaterAdd(
  { createItem, disabled, onClick, className, children, ...props },
  forwardedRef,
) {
  const engine = useContext(EngineContext);
  if (!engine) throw new Error("RepeaterAdd must be inside Repeater.");
  const full = engine.count >= engine.max;
  const ref = useMergedRefs<HTMLElement>(forwardedRef, engine.mark("add"));
  return (
    <Button
      ref={ref}
      type="button"
      variant="outline"
      size={engine.size}
      data-slot="repeater-add"
      disabled={disabled || engine.disabled || full}
      focusableWhenDisabled={full && !engine.disabled}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) engine.add(createItem);
      }}
      className={mergeClassName(
        cn(
          "w-full border-dashed",
          // Why it doesn't work has to be readable, so it isn't faded.
          full &&
            !engine.disabled &&
            "text-muted-foreground data-disabled:not-aria-busy:opacity-100",
        ),
        className,
      )}
      {...props}
    >
      {children ?? (
        <>
          <PlusIcon aria-hidden="true" />
          {engine.addLabel}
        </>
      )}
      {full && (
        <>
          {" "}
          <span data-slot="repeater-limit" className="font-normal">
            {engine.words.atMost(engine.max)}
          </span>
        </>
      )}
    </Button>
  );
});
