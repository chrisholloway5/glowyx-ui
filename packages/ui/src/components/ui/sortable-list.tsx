"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import { GripVerticalIcon, LockIcon } from "lucide-react";
import {
  Children,
  type CSSProperties,
  createContext,
  type ForwardedRef,
  Fragment,
  forwardRef,
  isValidElement,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import {
  type DragOrderLabels,
  type DragOrderMove,
  moveMessages,
  type UseDragOrderReturn,
  useDragOrder,
} from "../../hooks/use-drag-order.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { typeOf } from "../../lib/unwrap-element.js";
import { FormValue, type FormValueField } from "./form-value.js";
import { Menu, MenuContent, MenuItem, MenuTrigger, type MenuTriggerProps } from "./menu.js";

/** All words that a Sortable List writes. */
export interface SortableListLabels extends DragOrderLabels {
  /** Said of an item that stays where it is, in place of its handle. */
  fixed: string;
  /** What a screen reader says when the list changes under a drag, which ends it. */
  interrupted: (item: string) => string;
}

const defaultLabels: SortableListLabels = {
  ...moveMessages,
  handle: (item) => `Reorder ${item}`,
  fixed: "Stays in place",
  interrupted: (item) => `The list has changed, so ${item} was not moved`,
};

/** What a list decides for itself, or its SortableGroup for all lists in it. */
export interface SortableOptions<Id extends string = string> {
  /** What people call an item. It names the handle, and is said after a move. Default: the id. */
  getItemLabel?: ((id: Id) => string) | undefined;
  /**
   * Which way the items follow each other. A horizontal list scrolls when it is too long, a grid
   * wraps. Default `"vertical"`.
   */
  orientation?: "vertical" | "horizontal" | "grid" | undefined;
  /**
   * What a pointer takes hold of: the `"handle"`, or the whole `"item"`. A finger then rests on an
   * item for a moment, so that it can still scroll. The handle stays, for the menu and the keyboard.
   * Default `"handle"`.
   */
  handle?: "handle" | "item" | undefined;
  /** Nothing can be moved, and nothing is sent with a form. Default `false`. */
  disabled?: boolean | undefined;
  /** An item for which this is true keeps its place, and the others go round it. */
  isItemDisabled?: ((id: Id) => boolean) | undefined;
  /**
   * Called once for each move, after `onValueChange`, with where the item was and where it is now. For
   * a server, or for an undo: the two swapped take the move back.
   */
  onReorder?: ((move: DragOrderMove) => void) | undefined;
  /** The words, for another language. */
  labels?: Partial<SortableListLabels> | undefined;
}

type Lists = Record<string, readonly string[]>;

/** What moves the items of one list, or of all lists in a group. */
interface Engine {
  order: UseDragOrderReturn;
  lists: Lists;
  words: SortableListLabels;
  orientation: "vertical" | "horizontal" | "grid";
  grab: "handle" | "item";
  disabled: boolean;
  isFixed: (id: string) => boolean;
  /** The items in the page, by id. */
  elements: Map<string, HTMLElement>;
  /** The order in which a list would stand if the dragged item were let go now. */
  preview: (list: string) => string[];
  /** Tells what people call a list. Returns the way back. */
  name: (list: string, label: string) => () => void;
}

/** There inside a SortableGroup, for the lists in it, but not for a list inside one of their items. */
const GroupContext = createContext<Engine | null>(null);

interface ListLook {
  engine: Engine;
  list: string;
  variant: "lines" | "separated" | "tiles";
  size: "sm" | "md" | "lg";
  numbered: boolean;
}
const ListContext = createContext<ListLook | null>(null);
const ItemContext = createContext<(ListLook & { id: string }) | null>(null);

const sameList = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((id, index) => id === b[index]);

function useSortable<Id extends string>(
  lists: Lists,
  change: (next: Record<string, string[]>) => void,
  {
    getItemLabel,
    orientation = "vertical",
    handle: grab = "handle",
    disabled = false,
    isItemDisabled,
    onReorder,
    labels,
  }: SortableOptions<Id>,
  canMove?: (item: string, from: string, to: string) => boolean,
): { engine: Engine; regions: ReactNode } {
  const words = { ...defaultLabels, ...labels };
  const [names, setNames] = useState<Record<string, string>>({});
  const [elements] = useState(() => new Map<string, HTMLElement>());
  const name = useCallback((list: string, label: string) => {
    setNames((now) => ({ ...now, [list]: label }));
    // eslint-disable-next-line -- it is only kept out of the rest
    return () => setNames(({ [list]: _, ...rest }) => rest);
  }, []);
  const { announce, region } = useAnnounce();
  /** Where the last move led among all items: useDragOrder knows only those that can move. */
  const landed = useRef<{ position: number; count: number } | undefined>(undefined);

  const itemLabel = (id: string) => getItemLabel?.(id as Id) ?? id;
  const isFixed = (id: string) => isItemDisabled?.(id as Id) ?? false;
  const movable = (list: string) => (lists[list] ?? []).filter((id) => !isFixed(id));
  const ids = [
    ...Object.keys(lists),
    ...Object.keys(names).filter((list) => !Object.hasOwn(lists, list)),
  ];

  /** The items of a list after a move. Those that stay put keep their index. */
  const after = (list: string, item: string, to: { group: string; index: number }) => {
    const next = movable(list).filter((id) => id !== item);
    if (list === to.group) next.splice(to.index, 0, item);
    (lists[list] ?? []).forEach((id, index) => {
      if (isFixed(id)) next.splice(index, 0, id);
    });
    return next;
  };

  // Between two items that move, one that stays leaves a hole. In a list the others would only slide by
  // the size of the dragged one, and end up on it. In a grid each goes to the place of another.
  const hasHole = ids.some((list) => {
    const marks = (lists[list] ?? []).map((id) => (isFixed(id) ? "f" : "m")).join("");
    return /mf+m/.test(marks);
  });
  const asGrid = hasHole && orientation !== "grid";

  const order = useDragOrder({
    groups: ids.map((id) => ({
      id,
      label: names[id],
      items: movable(id),
      // One that isn't in the page has no name yet, and nobody would see where the item went.
      accepts: (item, from) => Object.hasOwn(names, id) && (canMove?.(item, from, id) ?? true),
    })),
    orientation: asGrid ? "grid" : orientation,
    grab,
    disabled,
    itemLabel,
    labels: {
      ...words,
      ...(asGrid && orientation === "vertical" && { earlier: words.up, later: words.down }),
      moved: (move) => words.moved({ ...move, ...landed.current }),
    },
    onMove: ({ item, from, to }) => {
      const target = after(to.group, item, to);
      const index = target.indexOf(item);
      landed.current = { position: index + 1, count: target.length };
      const next: Record<string, string[]> = {};
      for (const list of ids) next[list] = [...(lists[list] ?? [])];
      const before = next[from.group]?.indexOf(item) ?? 0;
      next[from.group] = after(from.group, item, to);
      next[to.group] = target;
      change(next);
      onReorder?.({
        item,
        from: { group: from.group, index: before },
        to: { group: to.group, index },
      });
    },
  });

  // useDragOrder ends a drag when the list becomes another one. Who drags sees it, others are told.
  const { dragging } = order;
  const contents = JSON.stringify(ids.map((id) => [id, movable(id)]));
  const seen = useRef({ contents, item: "" });
  useEffect(() => {
    const before = seen.current;
    seen.current = { contents, item: dragging?.item ?? "" };
    if (dragging && before.item === dragging.item && before.contents !== contents) {
      announce(words.interrupted(itemLabel(dragging.item)));
    }
  });

  return {
    engine: {
      order,
      lists,
      words,
      orientation,
      grab,
      disabled,
      isFixed,
      elements,
      preview: (list) => (dragging ? after(list, dragging.item, dragging.over) : []),
      name,
    },
    regions: (
      <>
        {order.region}
        {region}
      </>
    ),
  };
}

// ---- The list.

const listClasses = {
  // Forced colours take the fill of the gap away, so it gets a line there.
  base: "relative col-start-1 row-start-1 m-0 min-w-0 list-none p-0 data-gap:before:pointer-events-none data-gap:before:absolute data-gap:before:start-(--sortable-list-start) data-gap:before:top-(--sortable-list-top) data-gap:before:h-(--sortable-list-height) data-gap:before:w-(--sortable-list-width) data-gap:before:rounded-(--glowyx-sortable-list-radius,--theme(--radius-md)) data-gap:before:bg-muted data-gap:before:content-[''] forced-colors:data-gap:before:border forced-colors:data-gap:before:border-dashed",
  orientation: {
    vertical: "flex flex-col",
    // The padding keeps the ring of the dragged item, which the scrolling would cut off.
    horizontal: "-m-1 flex overflow-x-auto overflow-y-hidden overscroll-x-contain p-1",
    grid: "grid grid-cols-[repeat(auto-fill,minmax(min(100%,var(--glowyx-sortable-list-tile,7rem)),1fr))]",
  },
  gap: {
    sm: "gap-(--glowyx-sortable-list-gap,--spacing(1.5))",
    md: "gap-(--glowyx-sortable-list-gap,--spacing(2))",
    lg: "gap-(--glowyx-sortable-list-gap,--spacing(3))",
  },
  empty: { sm: "min-h-10", md: "min-h-14", lg: "min-h-18" },
};

export interface SortableListOwnProps<Id extends string = string> extends SortableOptions<Id> {
  /** The ids in order. Use it with `onValueChange`. Not in a SortableGroup, which holds them. */
  value?: readonly Id[] | undefined;
  /** The order at the start, and after a form's reset. */
  defaultValue?: readonly Id[] | undefined;
  /** Called with the new order once an item is let go, not on every step. */
  onValueChange?: ((value: Id[]) => void) | undefined;
  /** What the list holds, for screen readers and, in a SortableGroup, for the menu: "Move to Later". */
  label: string;
  /** Draws an item: a SortableItem with this id as its `value`. */
  children: (id: Id, index: number) => ReactNode;
  /** The list's name in the `value` of its SortableGroup. */
  id?: string | undefined;
  /**
   * `"lines"` joins the rows, `"separated"` puts space between them, `"tiles"` are for a grid.
   * Default `"tiles"` in a grid, else `"lines"`.
   */
  variant?: "lines" | "separated" | "tiles" | undefined;
  /** The room in a row, and the size of its handle: 24, 32 or 36 px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Shows the place of each item, from 1. Default `false`. */
  numbered?: boolean | undefined;
  /** Shown while there is nothing in the list, such as "Drop a task here". */
  empty?: ReactNode | undefined;
  /** Sends the ids with the form, one entry for each, in order. */
  name?: string | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
}

export type SortableListProps<Id extends string = string> = Omit<
  PartProps<"div">,
  "children" | "defaultValue" | "onChange" | "render"
> &
  SortableListOwnProps<Id>;

/** Shows where the dragged item would land: the sizes of what stands before it, added up. */
function useGap(
  list: RefObject<HTMLElement | null>,
  id: string,
  engine: Engine,
  variant: ListLook["variant"],
) {
  const { dragging } = engine.order;
  const isOver = dragging?.over.group === id;

  useIsomorphicLayoutEffect(() => {
    const element = list.current;
    const item = dragging && engine.elements.get(dragging.item);
    if (!isOver || !element || !item) return;
    const { orientation, elements, preview } = engine;
    const order = preview(id);
    const index = order.indexOf(dragging.item);
    const style = getComputedStyle(element);
    const number = (text: string | undefined) => Number.parseFloat(text ?? "") || 0;
    const [top, start] = [number(style.paddingTop), number(style.paddingInlineStart)];
    const own = item.getBoundingClientRect();
    let place: [start: number, top: number, width: string, height: string];

    if (orientation === "grid") {
      const columns = style.gridTemplateColumns.split(" ");
      const width = number(columns[0]) || own.width;
      const row = Math.floor(index / columns.length);
      const other = elements.get(engine.lists[id]?.[row * columns.length] ?? "");
      place = [
        start + (index % columns.length) * (width + number(style.columnGap)),
        other ? other.offsetTop : top + row * (own.height + number(style.rowGap)),
        `${width}px`,
        `${other ? other.offsetHeight : own.height}px`,
      ];
    } else {
      const across = orientation === "horizontal";
      const between = variant === "lines" ? -1 : number(across ? style.columnGap : style.rowGap);
      let before = 0;
      for (const other of order.slice(0, index)) {
        const box = elements.get(other)?.getBoundingClientRect();
        if (box) before += (across ? box.width : box.height) + between;
      }
      place = across
        ? [start + before, top, `${own.width}px`, `calc(100% - ${2 * top}px)`]
        : [start, top + before, `calc(100% - ${2 * start}px)`, `${own.height}px`];
    }
    element.style.setProperty("--sortable-list-start", `${place[0]}px`);
    element.style.setProperty("--sortable-list-top", `${place[1]}px`);
    element.style.setProperty("--sortable-list-width", place[2]);
    element.style.setProperty("--sortable-list-height", place[3]);
    // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
    element.dataset.gap = "";
    return () => {
      delete element.dataset.gap;
    };
  }, [isOver, dragging?.item, dragging?.over.index]);
}

type FrameProps = Omit<
  SortableListProps,
  keyof SortableOptions | "value" | "defaultValue" | "onValueChange" | "id"
> & { engine: Engine; list: string; regions?: ReactNode; id?: string | undefined };

/** The list itself, whoever holds its order. */
const Frame = forwardRef<HTMLDivElement, FrameProps>(function Frame(
  {
    engine,
    list,
    regions,
    label,
    children,
    variant = engine.orientation === "grid" ? "tiles" : "lines",
    size = "md",
    numbered = false,
    empty,
    name,
    form,
    "aria-label": ariaLabel = label,
    "aria-labelledby": labelledBy,
    "aria-describedby": describedBy,
    ...props
  },
  ref,
) {
  const { orientation, order } = engine;
  const ids = engine.lists[list] ?? [];
  const items = useRef<HTMLElement>(null);
  const { ref: groupRef, ...groupProps } = order.groupProps(list);
  const listRef = useMergedRefs<HTMLElement>(items, groupRef);
  useGap(items, list, engine, variant);

  const draw = (field?: FormValueField) => {
    const names = labelledBy ?? field?.["aria-labelledby"];
    const List = numbered ? "ol" : "ul";
    // A disabled Field says so only here.
    const disabled = engine.disabled || field?.disabled === true;
    const look: ListLook = { engine: { ...engine, disabled }, list, variant, size, numbered };
    const drawn = (
      <List
        ref={listRef}
        data-slot="sortable-list-items"
        // Safari takes a list without marks for no list.
        role="list"
        aria-label={names ? undefined : ariaLabel}
        aria-labelledby={names}
        aria-describedby={describedBy ?? field?.["aria-describedby"]}
        onFocus={field?.onFocus}
        onBlur={field?.onBlur}
        {...groupProps}
        className={cn(
          listClasses.base,
          listClasses.orientation[orientation],
          variant !== "lines" && listClasses.gap[size],
          ids.length === 0 && [
            listClasses.empty[size],
            "rounded-md border border-input border-dashed",
          ],
        )}
      >
        {ids.map((id, index) => (
          <Fragment key={id}>{children(id, index)}</Fragment>
        ))}
      </List>
    );
    return <ListContext.Provider value={look}>{drawn}</ListContext.Provider>;
  };
  // A press on the label of a Field leads to the first handle.
  const focusRef = {
    get current() {
      return (
        items.current?.querySelector<HTMLElement>("button[data-slot=sortable-handle]:enabled") ??
        null
      );
    },
  };

  return usePart(
    "div",
    "sortable-list",
    "relative grid w-full min-w-0 grid-cols-[minmax(0,1fr)]",
    {
      ...props,
      children: (
        <>
          {name === undefined ? (
            draw()
          ) : (
            <FormValue
              value={ids}
              name={name}
              form={form}
              disabled={engine.disabled}
              focusRef={focusRef}
            >
              {draw}
            </FormValue>
          )}
          {ids.length === 0 && empty !== undefined && (
            <div
              data-slot="sortable-list-empty"
              className="wrap-anywhere pointer-events-none relative col-start-1 row-start-1 self-center px-3 py-2 text-center text-muted-foreground text-sm"
            >
              {empty}
            </div>
          )}
          {regions}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      "data-variant": variant,
      "data-size": size,
      "data-orientation": orientation,
      "data-disabled": engine.disabled ? "" : undefined,
    },
  );
});

/** What the holder of the order needs, apart from what the list itself does. */
function splitProps<Id extends string>({
  value,
  defaultValue,
  onValueChange,
  getItemLabel,
  orientation,
  handle,
  disabled,
  isItemDisabled,
  onReorder,
  labels,
  ...rest
}: SortableListProps<Id>) {
  const options = {
    getItemLabel,
    orientation,
    handle,
    disabled,
    isItemDisabled,
    onReorder,
    labels,
  };
  return { value, defaultValue, onValueChange, options, rest };
}

const GroupedList = forwardRef<HTMLDivElement, { list: SortableListProps; engine: Engine }>(
  function GroupedList({ list, engine }, ref) {
    const { rest } = splitProps(list);
    const { id = "", label } = rest;
    const { name } = engine;
    useIsomorphicLayoutEffect(() => name(id, label), [name, id, label]);
    return <Frame {...rest} ref={ref} engine={engine} list={id} />;
  },
);

const none: readonly string[] = [];

const LoneList = forwardRef<HTMLDivElement, { list: SortableListProps }>(function LoneList(
  { list: props },
  ref,
) {
  const { value, defaultValue = none, onValueChange, options, rest } = splitProps(props);
  const list = rest.id ?? "list";
  const reset = useFormReset(ref);
  const [ids, setIds] = useResetValue(reset.key, value, defaultValue, sameList);
  const { engine, regions } = useSortable(
    { [list]: ids },
    ({ [list]: next = [] }) => {
      setIds(next);
      onValueChange?.(next);
    },
    options,
  );
  return <Frame {...rest} ref={reset.ref} engine={engine} list={list} regions={regions} />;
});

/**
 * A list that people put in order: by dragging, from the menu of each handle, or with Alt and an arrow
 * key. The order changes once an item is let go. In a SortableGroup it takes items of the other lists,
 * too, and the group holds the order.
 */
export const SortableList = forwardRef<HTMLDivElement, SortableListProps>(
  function SortableList(props, ref) {
    const group = useContext(GroupContext);
    return group ? (
      <GroupedList list={props} engine={group} ref={ref} />
    ) : (
      <LoneList list={props} ref={ref} />
    );
  },
  // forwardRef drops the type parameter, which ties the ids to what the functions are called with.
) as unknown as <Id extends string = string>(
  props: SortableListProps<Id> & RefAttributes<HTMLDivElement>,
) => ReactElement;

// ---- The item.

const itemClasses = {
  base: [
    "relative min-w-0 border border-border bg-card text-card-foreground",
    // The hook moves the item itself, so what lifts it is only its look.
    "data-dragging:rounded-(--glowyx-sortable-list-radius,--theme(--radius-md)) data-dragging:border-transparent data-dragging:bg-popover data-dragging:text-popover-foreground data-dragging:ring-1 data-dragging:ring-primary/30",
    "forced-colors:data-dragging:border-[Highlight]",
    "data-dragging:shadow-[shadow:var(--glowyx-shadow-drag,var(--popup-shadow,0_12px_32px_oklch(0.18_0.02_265_/_0.2)))]",
  ].join(" "),
  row: "wrap-anywhere flex items-center",
  rowSize: {
    sm: "min-h-(--glowyx-sortable-list-height,--spacing(8)) gap-1.5 py-0.75 text-sm",
    md: "min-h-(--glowyx-sortable-list-height,--spacing(10)) gap-2 py-1.75 text-sm",
    lg: "min-h-(--glowyx-sortable-list-height,--spacing(13)) gap-3 py-2.75 text-base",
  },
  // A handle has room of its own around the grip.
  start: {
    text: { sm: "ps-2.5", md: "ps-3", lg: "ps-4" },
    handle: { sm: "ps-1", md: "ps-1.5", lg: "ps-2" },
  },
  end: {
    text: { sm: "pe-2.5", md: "pe-3", lg: "pe-4" },
    handle: { sm: "pe-1", md: "pe-1.5", lg: "pe-2" },
  },
  tile: "wrap-anywhere isolate overflow-hidden rounded-(--glowyx-sortable-list-radius,--theme(--radius-md)) text-sm",
  lines: {
    vertical:
      "not-first:-mt-px first:rounded-t-(--glowyx-sortable-list-radius,--theme(--radius-md)) last:rounded-b-(--glowyx-sortable-list-radius,--theme(--radius-md))",
    horizontal:
      "not-first:-ms-px first:rounded-s-(--glowyx-sortable-list-radius,--theme(--radius-md)) last:rounded-e-(--glowyx-sortable-list-radius,--theme(--radius-md))",
    grid: "rounded-(--glowyx-sortable-list-radius,--theme(--radius-md))",
  },
};

/** What stands at an edge of a row. CSS can't tell: a text before a handle is no element. */
const edgeOf = (child: ReactNode) =>
  isValidElement(child) && typeOf(child) === SortableHandle ? "handle" : "text";

const numberClasses = {
  base: "flex shrink-0 items-center justify-center rounded-full border border-border bg-muted px-1 font-medium text-foreground text-xs tabular-nums",
  size: { sm: "h-5 min-w-5", md: "h-6 min-w-6", lg: "h-7 min-w-7" },
};

export interface SortableItemOwnProps {
  /** The id of the item, as in the list's `value`. */
  value: string;
}

export type SortableItemProps = Omit<PartProps<"li">, "value"> & SortableItemOwnProps;

/** One item of a SortableList. Put a SortableHandle in it, and whatever you like. */
export const SortableItem = forwardRef<HTMLLIElement, SortableItemProps>(function SortableItem(
  { value, children, ...props },
  ref,
) {
  const look = useContext(ListContext);
  if (!look) throw new Error("SortableItem must be inside SortableList.");
  const { engine, list, variant, size, numbered } = look;
  const { elements, grab, orientation, order } = engine;
  const fixed = engine.isFixed(value);
  const held = grab === "item" && !fixed && !engine.disabled;
  const { ref: dragRef, style, ...dragProps } = order.itemProps(value);

  const own = useRef<HTMLElement>(null);
  const merged = useMergedRefs<HTMLElement>(
    ref as ForwardedRef<HTMLElement>,
    own,
    fixed ? undefined : dragRef,
  );
  useIsomorphicLayoutEffect(() => {
    const element = own.current;
    if (!element) return;
    elements.set(value, element);
    return () => {
      // In another list the item is another element, which may be there already.
      if (elements.get(value) === element) elements.delete(value);
    };
  }, [elements, value]);

  const isTile = variant === "tiles";
  const parts = Children.toArray(children);
  return usePart(
    "li",
    "sortable-item",
    cn(
      "group/sortable-item",
      itemClasses.base,
      isTile
        ? itemClasses.tile
        : [
            itemClasses.row,
            itemClasses.rowSize[size],
            itemClasses.start[edgeOf(parts[0])][size],
            itemClasses.end[edgeOf(parts.at(-1))][size],
          ],
      variant === "separated" && "rounded-(--glowyx-sortable-list-radius,--theme(--radius-md))",
      variant === "lines" && itemClasses.lines[orientation],
      orientation === "horizontal" && "max-w-full shrink-0",
      held && "cursor-(--glowyx-cursor-drag,grab) data-dragging:cursor-grabbing",
    ),
    {
      ...props,
      children: (
        <ItemContext.Provider value={{ ...look, id: value }}>
          {/* A list inside an item is a list of its own. */}
          <GroupContext.Provider value={null}>
            {numbered && (
              <span
                data-slot="sortable-item-number"
                aria-hidden="true"
                className={cn(
                  numberClasses.base,
                  numberClasses.size[size],
                  isTile && "absolute start-1.5 top-1.5 z-1 bg-popover",
                )}
              >
                {(engine.lists[list] ?? []).indexOf(value) + 1}
              </span>
            )}
            {children}
          </GroupContext.Provider>
        </ItemContext.Provider>
      ),
    },
    merged as unknown as ForwardedRef<HTMLElement>,
    fixed
      ? { "data-fixed": "" }
      : engine.disabled
        ? undefined
        : { ...dragProps, style: style as CSSProperties | undefined },
  );
});

// ---- The handle.

const handleClasses = {
  base: [
    // Before the number, where it comes right after it.
    "[[data-slot=sortable-item-number]+&]:order-first",
    "flex shrink-0 items-center justify-center rounded-sm text-muted-foreground",
    "[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  ].join(" "),
  button: [
    "cursor-(--glowyx-cursor-drag,grab) select-none border-0 bg-transparent p-0",
    "transition-[color,background-color,opacity,box-shadow] duration-150 motion-reduce:transition-none",
    "group-hover/sortable-item:text-foreground hover:bg-muted hover:text-foreground data-popup-open:bg-muted data-popup-open:text-foreground",
    "focus-visible:text-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
    "disabled:cursor-default disabled:bg-transparent disabled:opacity-50 aria-disabled:cursor-default aria-disabled:bg-transparent",
    // Only the grip is dimmed: the handle keeps the focus, and its ring has to be seen.
    "aria-disabled:[&_svg]:opacity-50 forced-colors:disabled:text-[GrayText] forced-colors:disabled:opacity-100 forced-colors:aria-disabled:text-[GrayText]",
  ].join(" "),
  // Where nothing hovers, as on a phone, it is always there.
  quiet:
    "[@media(hover:hover)]:[&:not(:focus-visible,[data-popup-open],[data-slot=sortable-item]:is(:hover,[data-dragging])_*)]:opacity-0",
  size: { sm: "size-6", md: "size-8", lg: "size-9" },
  tile: "absolute end-1.5 top-1.5 z-1 bg-popover text-popover-foreground shadow-sm ring-1 ring-border",
};

export type SortableHandleProps = MenuTriggerProps;

/**
 * The grip of an item. Dragging it moves the item, a press opens a menu with the places it can go to, and
 * Alt with an arrow key moves it at once. In an item that stays put it is a lock.
 */
export const SortableHandle = forwardRef<HTMLButtonElement, SortableHandleProps>(
  function SortableHandle({ className, children, ...props }, ref) {
    const look = useContext(ItemContext);
    if (!look) throw new Error("SortableHandle must be inside SortableItem.");
    const { engine, id, size, variant } = look;
    const { order, words, grab } = engine;
    const { ref: dragRef, ...dragProps } = order.handleProps(id);
    const merged = useMergedRefs<HTMLButtonElement>(ref, dragRef);
    const classes = cn(
      handleClasses.base,
      handleClasses.size[size],
      variant === "tiles" && handleClasses.tile,
    );

    if (engine.isFixed(id)) {
      return (
        <span
          data-slot="sortable-handle"
          data-fixed=""
          className={cn(
            classes,
            variant !== "tiles" && "relative",
            // It stands where the handles of the others do. A lock has no state to call a function with.
            typeof className === "string" && className,
          )}
        >
          <LockIcon aria-hidden="true" data-slot="sortable-handle-lock" className="size-3.5" />
          <span data-slot="sortable-handle-text" className="sr-only">
            {words.fixed}
          </span>
        </span>
      );
    }

    const moves = order.moves(id);
    const idle = moves.length === 0 && !engine.disabled;
    return (
      <Menu
        onOpenChange={(open, details) => {
          if (open && idle) details.cancel();
        }}
      >
        <MenuTrigger
          ref={merged}
          {...mergeProps<"button">(
            {
              ...dragProps,
              ...(engine.disabled && { disabled: true }),
              // An only item has nowhere to go. It keeps the focus all the same: it may have just come.
              ...(idle && { "aria-disabled": true, onPointerDown: undefined }),
            },
            props as object,
          )}
          data-slot="sortable-handle"
          className={mergeClassName(
            cn(classes, handleClasses.button, grab === "item" && handleClasses.quiet),
            className,
          )}
        >
          {children ?? <GripVerticalIcon aria-hidden="true" />}
        </MenuTrigger>
        <MenuContent align="start">
          {moves.map(({ key, label, run }) => (
            <MenuItem key={key} onClick={run}>
              {label}
            </MenuItem>
          ))}
        </MenuContent>
      </Menu>
    );
  },
);

// ---- Several lists.

export interface SortableGroupOwnProps<List extends string = string, Id extends string = string>
  extends SortableOptions<Id> {
  /** The ids in each list, by the list's `id`. Use it with `onValueChange`. */
  value?: Readonly<Record<List, readonly Id[]>> | undefined;
  /** The lists at the start, and after a form's reset. */
  defaultValue?: Readonly<Record<List, readonly Id[]>> | undefined;
  /** Called with all lists once an item is let go. */
  onValueChange?: ((value: Record<List, Id[]>) => void) | undefined;
  /** Whether an item may go from one list to another. Default: everywhere. */
  canMove?: ((item: Id, from: List, to: List) => boolean) | undefined;
}

export type SortableGroupProps<List extends string = string, Id extends string = string> = Omit<
  PartProps<"div">,
  "defaultValue" | "onChange"
> &
  SortableGroupOwnProps<List, Id>;

const sameLists = (a: Lists, b: Lists) =>
  sameList(Object.keys(a), Object.keys(b)) &&
  Object.keys(a).every((list) => sameList(a[list] ?? [], b[list] ?? []));

/**
 * Lets items go from one SortableList to another. It holds the order of all of them; each list in it
 * has an `id` and a `label`.
 */
export const SortableGroup = forwardRef<HTMLDivElement, SortableGroupProps>(function SortableGroup(
  {
    value,
    defaultValue = {},
    onValueChange,
    canMove,
    getItemLabel,
    orientation,
    handle,
    disabled,
    isItemDisabled,
    onReorder,
    labels,
    children,
    ...props
  },
  forwardedRef,
) {
  const { key, ref } = useFormReset(forwardedRef);
  const [lists, setLists] = useResetValue<Lists>(key, value, defaultValue, sameLists);
  const { engine, regions } = useSortable(
    lists,
    (next) => {
      setLists(next);
      onValueChange?.(next);
    },
    { getItemLabel, orientation, handle, disabled, isItemDisabled, onReorder, labels },
    canMove,
  );
  return usePart(
    "div",
    "sortable-group",
    "relative",
    {
      ...props,
      children: (
        <GroupContext.Provider value={engine}>
          {children}
          {regions}
        </GroupContext.Provider>
      ),
    },
    ref as unknown as ForwardedRef<HTMLElement>,
  );
}) as unknown as <List extends string = string, Id extends string = string>(
  props: SortableGroupProps<List, Id> & RefAttributes<HTMLDivElement>,
) => ReactElement;
