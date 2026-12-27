"use client";

import { Menu as BaseMenu } from "@base-ui/react/menu";
import { cn } from "cn";
import {
  ChevronsLeftRightIcon,
  ChevronsRightLeftIcon,
  GripVerticalIcon,
  PlusIcon,
  TriangleAlertIcon,
} from "lucide-react";
import {
  Children,
  Component,
  type CSSProperties,
  createContext,
  type FocusEvent,
  Fragment,
  forwardRef,
  isValidElement,
  type KeyboardEvent,
  memo,
  type ReactElement,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  type RefAttributes,
  type RefCallback,
  type RefObject,
  type SyntheticEvent,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPartContext } from "../../hooks/part-context.js";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import {
  type DragOrderChoice,
  type DragOrderLabels,
  type DragOrderMove,
  moveMessages,
  useDragOrder,
} from "../../hooks/use-drag-order.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useLayoutMotion } from "../../hooks/use-layout-motion.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useScrollState } from "../../hooks/use-scroll-state.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useVirtualRows } from "../../hooks/use-virtual-rows.js";
import type { KanbanCardData, KanbanMove, KanbanPlace } from "../../lib/kanban-moves.js";
import { isFocusable } from "../../lib/tabbable.js";
import { type Tone, toneRing } from "../../lib/tone-styles.js";
import { Badge } from "./badge.js";
import { Button } from "./button.js";
import { LinkArea, LinkOverlay } from "./link-overlay.js";
import { MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "./menu.js";
import { Skeleton } from "./skeleton.js";
import { Textarea } from "./textarea.js";

/** What a Kanban has to know of a column. Yours may have more fields. */
export interface KanbanColumnData {
  id: string;
  label: string;
  /** How many cards it should have at most. One more isn't forbidden, but the count turns to a warning. */
  limit?: number | undefined;
}

/** A row across all columns, such as a team. */
export interface KanbanLaneData {
  id: string;
  label: string;
}

/** A column that went from one place to another, both from 0. */
export interface KanbanColumnMove {
  /** The id of the column. */
  column: string;
  from: number;
  to: number;
}

/** All words that a Kanban writes. */
export interface KanbanLabels extends DragOrderLabels {
  /** Said to screen readers when a card is gone at the end of its drag. */
  interrupted: (card: string) => string;
  /** Stands in the menu of a card that can go nowhere. Default "There is no other place for it". */
  nowhere: string;
  /** Stands in a column without cards. Default "No cards". */
  empty: string;
  /** Read in place of the number at a column's name. Default "3 cards", "4 cards, at most 3". */
  count: (count: number, limit: number | undefined) => string;
  /** Default "Loading cards". */
  loading: string;
  /** Names the row of columns above a narrow board. Default "Columns". */
  columns: string;
  /** The lane of cards whose own isn't among `lanes`. Default "Other". */
  otherLane: string;
  /** Default "Collapse In progress" and "Expand In progress". */
  collapse: (column: string) => string;
  expand: (column: string) => string;
  /** On the button at the foot of a column. Default "Add a card". */
  add: string;
  /** The whole name of that button, and of the field. It begins with `add`. Default "Add a card to In progress". */
  addTo: (column: string) => string;
  /** Default "Add" and "Cancel". */
  save: string;
  cancel: string;
  /** Said to screen readers. Default "Added: Buy the paint". */
  added: (text: string) => string;
  /** Shown when `onAdd` was refused. Default "That couldn't be added. Your text is still here." */
  failed: string;
}

const english: KanbanLabels = {
  ...moveMessages,
  moved: ({ item, position, count, group }) =>
    `${item}, moved to ${group ? `${group}, ` : ""}position ${position} of ${count}`,
  interrupted: (card) => `The board has changed, so ${card} was not moved`,
  nowhere: "There is no other place for it",
  empty: "No cards",
  count: (count, limit) =>
    `${count} ${count === 1 ? "card" : "cards"}${limit === undefined ? "" : `, at most ${limit}`}`,
  loading: "Loading cards",
  columns: "Columns",
  otherLane: "Other",
  collapse: (column) => `Collapse ${column}`,
  expand: (column) => `Expand ${column}`,
  add: "Add a card",
  addTo: (column) => `Add a card to ${column}`,
  save: "Add",
  cancel: "Cancel",
  added: (text) => `Added: ${text}`,
  failed: "That couldn't be added. Your text is still here.",
};

type Size = "sm" | "md" | "lg";
type Surface = "tinted" | "outlined" | "plain";

export interface KanbanOwnProps<
  Card extends KanbanCardData = KanbanCardData,
  Column extends KanbanColumnData = KanbanColumnData,
> {
  /** What the board shows, for screen readers: "Kitchen fit-out". */
  label: string;
  /** The columns from first to last. */
  columns: readonly Column[];
  /** All cards in one list. Those of a column stand in it in the order of the list. */
  cards: readonly Card[];
  /** What people call a card. Its handle is named by it: "Move Fix login". */
  getCardLabel: (card: Card) => string;
  /** Draws a column with its cards: a KanbanColumn. With `lanes` it is asked once for each lane, too. */
  children: (column: Column, cards: readonly Card[], lane: KanbanLaneData | undefined) => ReactNode;
  /**
   * Called once for each move, when the card is let go. Put `moveCard(cards, move)` into your state. A board without it
   * can only be read.
   */
  onMove?: ((move: KanbanMove<Card>) => void) | undefined;
  /** Whether a card may go to another column or lane. One that doesn't take it is dimmed during the drag, and isn't in the menu. */
  canMove?:
    | ((card: Card, to: { column: string; lane?: string | undefined }) => boolean)
    | undefined;
  /**
   * The cards of a column stand in an order of their own, such as by day: they only go to another column or lane, and none
   * up or down. Default `false`.
   */
  sorted?: boolean | undefined;
  /** Lets people put the columns in another order. Give `columns` back in that order. */
  onColumnMove?: ((move: KanbanColumnMove) => void) | undefined;
  /** Makes the title of a card, and the card around it, a button that calls this. A card with an `href` is a link instead. */
  onCardOpen?: ((card: Card) => void) | undefined;
  /** Rows across the columns. A card says its own in `lane`. */
  lanes?: readonly KanbanLaneData[] | undefined;
  /** The text and the room in the cards. Default `"md"`. */
  size?: Size | undefined;
  /** How the columns are set off from the page. Default `"tinted"`. */
  surface?: Surface | undefined;
  /** The width of a column: a length, or `"minmax(14rem, 1fr)"` for columns that share the board. Default `"18rem"`. */
  columnWidth?: string | undefined;
  /** Gives each column a button that folds it to a strip. Cards can be dropped on that. Default `false`. */
  collapsible?: boolean | undefined;
  /** The ids of the folded columns. Use it with `onCollapsedChange`. */
  collapsed?: readonly string[] | undefined;
  /** The columns that are folded at the start. */
  defaultCollapsed?: readonly string[] | undefined;
  onCollapsedChange?: ((collapsed: string[]) => void) | undefined;
  /** Shows placeholders in place of the cards. Default `false`. */
  loading?: boolean | undefined;
  /** Nothing can be moved or added. Default `false`. */
  disabled?: boolean | undefined;
  /** The level of the headings of columns and lanes. Default `3`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** The words, for another language. */
  labels?: Partial<KanbanLabels> | undefined;
}

export type KanbanProps<
  Card extends KanbanCardData = KanbanCardData,
  Column extends KanbanColumnData = KanbanColumnData,
> = Omit<PartProps<"div">, keyof KanbanOwnProps | "aria-label"> & KanbanOwnProps<Card, Column>;

// ---- Which card stands where.

/** The extra lane has no id. */
interface Lane {
  id: string | undefined;
  label: string;
}

/** A column, or what a lane has of it: something that a card is dropped on. */
interface Cell {
  /** Its name among all cells. */
  key: string;
  column: KanbanColumnData;
  lane: Lane | undefined;
  /** What people call it: "In review, Kitchen team". */
  name: string;
  cards: KanbanCardData[];
  ids: string[];
}

/** Cells side by side: the whole columns, only their heads above the lanes, or one lane. */
interface Row {
  part: "whole" | "head" | "lane";
  lane: Lane | undefined;
  cells: Cell[];
}

interface Layout {
  rows: Row[];
  /** All that takes cards. */
  cells: Cell[];
  cards: ReadonlyMap<string, KanbanCardData>;
}

const cellOf = (column: KanbanColumnData, lane?: Lane): Cell => ({
  key: lane ? JSON.stringify([column.id, lane.id ?? null]) : column.id,
  column,
  lane,
  name: lane ? `${column.label}, ${lane.label}` : column.label,
  cards: [],
  ids: [],
});

/** Puts each card into its cell. One whose column isn't there isn't drawn. */
function arrange(
  columns: readonly KanbanColumnData[],
  cards: readonly KanbanCardData[],
  lanes: readonly KanbanLaneData[] | undefined,
  otherLane: string,
): Layout {
  const drawn = new Map<string, KanbanCardData>();
  const put = (cells: readonly Cell[], card: KanbanCardData) => {
    const cell = cells.find(({ column }) => column.id === card.column);
    if (!cell) return;
    cell.cards.push(card);
    cell.ids.push(card.id);
    drawn.set(card.id, card);
  };
  const row = (part: Row["part"], lane?: Lane): Row => ({
    ...{ part, lane },
    cells: columns.map((column) => cellOf(column, lane)),
  });
  if (!lanes) {
    const whole = row("whole");
    for (const card of cards) put(whole.cells, card);
    return { rows: [whole], cells: whole.cells, cards: drawn };
  }
  const head = row("head");
  const own = new Map(lanes.map((lane) => [lane.id, row("lane", lane)]));
  const other = row("lane", { id: undefined, label: otherLane });
  for (const card of cards) {
    put(head.cells, card);
    put((own.get(card.lane ?? "") ?? other).cells, card);
  }
  const rows = [...own.values()];
  if (other.cells.some(({ ids }) => ids.length > 0)) rows.push(other);
  return { rows: [head, ...rows], cells: rows.flatMap(({ cells }) => cells), cards: drawn };
}

/** Whether the cards stand in the same cells in the same order. */
const isSameOrder = (a: Layout, b: Layout) =>
  a.cells.length === b.cells.length &&
  a.cells.every(({ key, ids }, at) => {
    const other = b.cells[at];
    return (
      key === other?.key &&
      ids.length === other.ids.length &&
      ids.every((id, index) => id === other.ids[index])
    );
  });

// ---- What the parts know of the board.

/** What useDragOrder has to know the element of. */
type Kind = "card" | "cardHandle" | "cards" | "column" | "columnHandle";

/** Nothing in it changes during a drag, so no card is drawn again for one. */
interface Board {
  words: KanbanLabels;
  size: Size;
  surface: Surface;
  headingLevel: number;
  /** Nothing can be moved or added. */
  isOff: boolean;
  movesCards: boolean;
  movesColumns: boolean;
  isLoading: boolean;
  collapsible: boolean;
  folded: readonly string[];
  opens: boolean;
  /** The box that the lanes scroll in. Without lanes each column scrolls by itself. */
  scroller: RefObject<HTMLElement | null> | undefined;
  labelOf: (card: string) => string;
  cardMenu: BaseMenu.Handle<string>;
  columnMenu: BaseMenu.Handle<string>;
  attach: (kind: Kind, id: string, element: HTMLElement | null) => void;
  press: (event: ReactPointerEvent<HTMLElement>, card: string) => void;
  onHandle: (event: SyntheticEvent<HTMLElement>, kind: Kind, id: string) => void;
  open: (card: string) => void;
  fold: (column: string) => void;
}

/** What changes during a drag. Only the columns look at it. */
interface Drag {
  /** The key of the cell that the card is over. */
  over: string | undefined;
  /** The keys of those that don't take it. */
  refused: readonly string[];
  /** From the press on a card until it is let go, for columns that don't draw all of theirs. */
  isHeld: boolean;
  /** The card that was moved last. It stays in the page, as the focus is on it. */
  moved: string | undefined;
}

interface View {
  cell: Cell;
  part: Row["part"];
  isFolded: boolean;
}

const [BoardProvider, useBoard] = createPartContext<Board>("Kanban");
const [DragProvider, useDrag] = createPartContext<Drag>("Kanban");
const [ViewProvider, useView] = createPartContext<View>("KanbanColumn");
const RowContext = createContext<Row>({ part: "whole", lane: undefined, cells: [] });

/** A ref that tells the board of an element. It stays the same, or React would set it anew each time. */
function useAttach(kind: Kind, id: string): RefCallback<HTMLElement> {
  const { attach } = useBoard("KanbanColumn");
  return useCallback((element) => attach(kind, id, element), [attach, kind, id]);
}

/**
 * Makes a box that scrolls a Tab stop while nothing in it takes the focus, as on a board that can only be read. Without it
 * nobody could scroll that with the keyboard.
 */
function useScrollStop(box: RefObject<HTMLElement | null>, name: string) {
  const across = useScrollState({ target: box, axis: "x" }).overflowing;
  const down = useScrollState({ target: box }).overflowing;
  const [isStop, setIsStop] = useState(false);
  // eslint-disable-next-line -- after every render on purpose: that is when something comes or goes in it
  useEffect(() => {
    const element = box.current;
    // Taken away from a box that has the focus, the focus would be nowhere.
    if (!element || element === document.activeElement) return;
    const inside = element.querySelectorAll<HTMLElement>(
      "a[href],button,input,textarea,[tabindex]",
    );
    const holds = () => [...inside].some((one) => one.tabIndex >= 0 && isFocusable(one));
    // eslint-disable-next-line -- only the page knows what in it takes the focus
    setIsStop((across || down) && !holds());
  });
  return isStop ? { tabIndex: 0, role: "group", "aria-label": name } : undefined;
}

/** An outline and not a ring, which would lie below what the box holds. */
const stopClasses =
  "outline-ring focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:-outline-offset-3 focus-visible:outline-solid";

const none: readonly string[] = [];
/** With more cards than this a column draws only those near its view. */
const MANY = 100;
/** So many more, above and below, while a card is held: a drag goes by what was there when it began. */
const MORE = 60;

interface BeforeChangeProps {
  layout: Layout;
  onChange: () => void;
}

/** Draws nothing. Only a class is told of the moment right before React changes the page. */
class BeforeChange extends Component<BeforeChangeProps> {
  override getSnapshotBeforeUpdate({ layout }: BeforeChangeProps): null {
    if (layout !== this.props.layout && !isSameOrder(layout, this.props.layout)) {
      this.props.onChange();
    }
    return null;
  }
  // React asks for this beside the other.
  override componentDidUpdate(): void {}
  override render(): null {
    return null;
  }
}

/** The menu of all handles: one for the whole board, since a board has hundreds of them. */
function MoveMenu({
  handle,
  align,
  movesOf,
  nowhere,
}: {
  handle: BaseMenu.Handle<string>;
  /** The side of the card or column that its handle is at. */
  align: "start" | "end";
  movesOf: (id: string) => DragOrderChoice[];
  nowhere: string;
}) {
  return (
    <BaseMenu.Root handle={handle}>
      {({ payload }) => {
        const moves = payload === undefined ? [] : movesOf(payload);
        const isAway = ({ key }: DragOrderChoice) => key.startsWith("group:");
        const [near, away] = [moves.filter((move) => !isAway(move)), moves.filter(isAway)];
        const draw = ({ key, label, run }: DragOrderChoice) => (
          <MenuItem key={key} onClick={run}>
            {label}
          </MenuItem>
        );
        return (
          <MenuContent align={align}>
            {away.map(draw)}
            {near.length > 0 && away.length > 0 && <MenuSeparator />}
            {near.map(draw)}
            {moves.length === 0 && <MenuItem disabled>{nowhere}</MenuItem>}
          </MenuContent>
        );
      }}
    </BaseMenu.Root>
  );
}

// ---- The columns above a narrow board.

interface ColumnTabsProps {
  cells: readonly Cell[];
  label: string;
  isLoading: boolean;
  scroller: RefObject<HTMLElement | null>;
  columnOf: (id: string) => HTMLElement | undefined;
}

/** On a phone one column fills the board. These lead to the others, and say which one is in view. */
const ColumnTabs = memo(function ColumnTabs({
  cells,
  label,
  isLoading,
  scroller,
  columnOf,
}: ColumnTabsProps) {
  const row = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [current, setCurrent] = useState(cells[0]?.column.id);

  const look = useStableCallback(() => {
    const box = scroller.current;
    if (!box?.clientWidth) return;
    const outer = box.getBoundingClientRect();
    const rtl = getComputedStyle(box).direction === "rtl";
    let best: { id: string; far: number } | undefined;
    for (const { column } of cells) {
      const inner = columnOf(column.id)?.getBoundingClientRect();
      if (!inner) continue;
      const far = Math.abs(rtl ? outer.right - inner.right : inner.left - outer.left);
      if (!best || far < best.far) best = { id: column.id, far };
    }
    if (best) setCurrent(best.id);
  });
  useEffect(() => {
    const box = scroller.current;
    look();
    box?.addEventListener("scroll", look, { passive: true });
    return () => box?.removeEventListener("scroll", look);
  }, [scroller, look]);

  // The row scrolls along, and only the row: scrollIntoView would take the page with it.
  useEffect(() => {
    const [box, tab] = [row.current, row.current?.querySelector("[aria-current]")];
    if (!box?.clientWidth || !tab) return;
    const [outer, inner] = [box.getBoundingClientRect(), tab.getBoundingClientRect()];
    box.scrollLeft += inner.left - outer.left - (outer.width - inner.width) / 2;
  });

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset has a border and a legend of its own, and holds fields
    <div
      ref={row}
      role="group"
      aria-label={label}
      data-slot="kanban-tabs"
      className="-mx-1 mb-1 hidden shrink-0 gap-1 overflow-x-auto overscroll-x-contain px-1 py-1.5 [scrollbar-width:none] @max-[40rem]/kanban:flex print:hidden"
    >
      {cells.map(({ column: { id, label }, ids }) => (
        <Button
          key={id}
          size="sm"
          variant={current === id ? "secondary" : "ghost"}
          aria-current={current === id ? "true" : undefined}
          onClick={() =>
            columnOf(id)?.scrollIntoView({
              behavior: reduced ? "instant" : "smooth",
              ...{ block: "nearest", inline: "start" },
            })
          }
        >
          {label}
          {!isLoading && (
            <span data-slot="kanban-tabs-count" className="text-muted-foreground tabular-nums">
              {ids.length}
            </span>
          )}
        </Button>
      ))}
    </div>
  );
});

// ---- The board.

const gridClasses =
  "grid w-min min-w-full shrink-0 grid-rows-[minmax(0,1fr)] gap-(--glowyx-kanban-gap,--spacing(3)) print:w-full print:min-w-0 print:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]! print:grid-rows-none";

interface BoxProps {
  label: string;
  boxRef: RefCallback<HTMLElement>;
  className: string;
  children: ReactNode;
}

/** What the columns scroll in. A part of its own, so that scrolling doesn't draw the board again. */
function Box({ label, boxRef, className, children }: BoxProps) {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={useMergedRefs<HTMLDivElement>(box, boxRef)}
      data-slot="kanban-box"
      {...useScrollStop(box, label)}
      className={cn(boxClasses, stopClasses, className)}
    >
      {children}
    </div>
  );
}

const boxClasses = [
  // The padding keeps the focus rings of the columns, which the scrolling would cut off.
  "-m-1 min-h-0 flex-1 overscroll-x-contain p-1 [scrollbar-color:var(--input)_transparent] [scrollbar-width:thin] print:overflow-visible",
  "[--glowyx-kanban-track:var(--glowyx-kanban-column)] @max-[40rem]/kanban:[--glowyx-kanban-track:85cqw]",
  // Not during a drag, which would be pulled back at each step to an edge.
  "@max-[40rem]/kanban:snap-x @max-[40rem]/kanban:snap-mandatory @max-[40rem]/kanban:scroll-px-1 group-data-dragging/kanban:snap-none!",
].join(" ");

/**
 * A board of columns with cards that go from one to the next: by dragging, from the menu of each card's handle, or with
 * Alt and an arrow key. It draws the cards of `cards` and tells you of each move.
 */
export const Kanban = forwardRef<HTMLElement, KanbanProps>(function Kanban(
  {
    label,
    columns,
    cards,
    getCardLabel,
    children,
    onMove,
    canMove,
    sorted = false,
    onColumnMove,
    onCardOpen,
    lanes,
    size = "md",
    surface = "tinted",
    columnWidth = "18rem",
    collapsible = false,
    collapsed,
    defaultCollapsed = none,
    onCollapsedChange,
    loading = false,
    disabled = false,
    headingLevel = 3,
    labels,
    style,
    ...props
  },
  ref,
) {
  const words = useMemo(() => ({ ...english, ...labels }), [labels]);
  const [folded, setFolded] = useControllableState<readonly string[]>({
    value: collapsed,
    defaultValue: defaultCollapsed,
    onValueChange: (ids) => onCollapsedChange?.([...ids]),
    name: "collapsed",
  });
  const root = useRef<HTMLElement>(null);
  const scroller = useRef<HTMLElement>(null);
  const laneId = useId();
  const { announce, region } = useAnnounce();

  const live = useMemo(
    () => arrange(columns, cards, lanes, words.otherLane),
    [columns, cards, lanes, words.otherLane],
  );
  /** The board as it was when a drag began. What has come since then shows after the drop, or it would push the cards about. */
  const [held, setHeld] = useState<{ layout: Layout; refused: readonly string[] } | null>(null);
  const { rows, cells, cards: byId } = held?.layout ?? live;

  // ---- Moving cards.

  const isOff = disabled || loading;
  const movesCards = !isOff && onMove !== undefined;
  const movesColumns = !isOff && onColumnMove !== undefined;
  const elements = useRef(new Map<string, HTMLElement>());
  const [moved, setMoved] = useState<string>();
  /** There while a key moves a card. With Left and Right it stays in its lane. */
  const keyed = useRef<Lane | null | undefined>(null);
  /** Whether a change comes from a drop, whose glide useDragOrder does. */
  const isOwn = useRef(false);
  /** How far the two columns of a drop were scrolled. */
  const scrolled = useRef<[list: HTMLElement, top: number][]>([]);

  const labelOf = useCallback(
    (id: string) => {
      const card = byId.get(id);
      return card ? getCardLabel(card) : id;
    },
    [byId, getCardLabel],
  );
  const takes = ({ column, lane }: Cell, id: string): boolean => {
    const card = byId.get(id);
    // Nothing goes to the lane of those that have none.
    if (!card || (lane && lane.id === undefined)) return false;
    return canMove?.(card, { column: column.id, ...(lane && { lane: lane.id }) }) ?? true;
  };

  /**
   * How far down a card was let go in a column that doesn't draw all of its cards. useDragOrder knows only of those that
   * were drawn when the drag began, so further down it goes by what is in view.
   */
  const inView = (cell: Cell, index: number): number => {
    const box = elements.current.get(`cards ${cell.key}`)?.getBoundingClientRect();
    if (cell.ids.length <= MANY || !box) return index;
    const seen = cell.ids.flatMap((id, at) => {
      const card = elements.current.get(`card ${id}`)?.getBoundingClientRect();
      return card && card.bottom > box.top && card.top < box.bottom ? [at] : [];
    });
    const [first = index, last = index] = [seen[0], seen.at(-1)];
    return Math.min(last + 1, Math.max(first, index));
  };

  const drop = (move: DragOrderMove) => {
    const { item, to } = move;
    const card = live.cards.get(item);
    const source = live.cells.find(({ ids }) => ids.includes(item));
    const target = live.cells.find(({ key }) => key === to.group);
    const shown = cells.find(({ key }) => key === to.group);
    if (!card || !source || !target || !shown) {
      announce(words.interrupted(labelOf(item)));
      return;
    }
    // Below the nearest card above it that is still there: others may have come or gone since the drag began.
    const others = target.ids.filter((id) => id !== item);
    const above = shown.ids
      .filter((id) => id !== item)
      .slice(0, held ? inView(shown, to.index) : to.index)
      .reverse()
      .find((id) => others.includes(id));
    const index = above === undefined ? 0 : others.indexOf(above) + 1;
    // It is told to screen readers once the card stands there.
    to.index = index;

    const placeOf = ({ column, lane }: Cell, ids: string[], at: number): KanbanPlace => ({
      column: column.id,
      ...(lane?.id !== undefined && { lane: lane.id }),
      index: at,
      after: ids[at - 1] ?? null,
    });
    const from = placeOf(source, source.ids, source.ids.indexOf(item));
    if (source === target && (sorted || from.index === index)) return;
    setMoved(item);
    if (held) {
      scrolled.current = [source, target].flatMap(({ key }) => {
        const list = elements.current.get(`cards ${key}`);
        return list ? [[list, list.scrollTop]] : [];
      });
    }
    isOwn.current = true;
    queueMicrotask(() => {
      isOwn.current = false;
    });
    onMove?.({ card, from, to: placeOf(target, others, index) });
  };

  const order = useDragOrder({
    groups: cells.map((cell) => ({
      id: cell.key,
      label: cell.name,
      items: cell.ids,
      accepts: (id) => (keyed.current === null || keyed.current === cell.lane) && takes(cell, id),
    })),
    grab: "item",
    disabled: !movesCards,
    itemLabel: labelOf,
    labels: words,
    onMove: drop,
  });
  const heads = rows[0]?.cells ?? [];
  const columnOrder = useDragOrder({
    groups: [{ id: "columns", items: heads.map(({ column }) => column.id) }],
    orientation: "horizontal",
    disabled: !movesColumns,
    itemLabel: (id) => heads.find(({ column }) => column.id === id)?.column.label ?? id,
    labels: words,
    onMove: ({ item, from, to }) =>
      onColumnMove?.({ column: item, from: from.index, to: to.index }),
  });

  const card = order.dragging?.item;
  const dragged = card ?? columnOrder.dragging?.item;
  if ((dragged !== undefined) !== (held !== null)) {
    const refused = (id: string) =>
      cells.filter((cell) => !cell.ids.includes(id) && !takes(cell, id)).map(({ key }) => key);
    setHeld(
      dragged === undefined
        ? null
        : { layout: live, refused: card === undefined ? none : refused(card) },
    );
  }

  // The mark goes on past React: no card is drawn again for it.
  useIsomorphicLayoutEffect(() => {
    if (dragged === undefined) return;
    const element = elements.current.get(`${card === undefined ? "column" : "card"} ${dragged}`);
    element?.setAttribute("data-dragging", "");
    return () => element?.removeAttribute("data-dragging");
  }, [card, dragged]);

  // A long column scrolls along with its first card in view when something above that comes or goes. After a drop it must
  // not: the cards had made room, or closed the gap, during the drag.
  useIsomorphicLayoutEffect(() => {
    for (const [list, top] of scrolled.current.splice(0)) list.scrollTop = top;
  });

  const glide = useLayoutMotion(root, { selector: "[data-slot=kanban-item]", duration: 200 });

  // ---- A press on a card in a board with long columns.

  const [isHeld, setIsHeld] = useState(false);
  useEffect(() => {
    if (!isHeld) return;
    const release = () => setIsHeld(false);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, [isHeld]);

  // ---- For the parts. All of these are called in events and effects.

  const attach = useStableCallback((kind: Kind, id: string, element: HTMLElement | null) => {
    if (element) elements.current.set(`${kind} ${id}`, element);
    else elements.current.delete(`${kind} ${id}`);
    const { ref } = {
      card: () => order.itemProps(id),
      cardHandle: () => order.handleProps(id),
      cards: () => order.groupProps(id),
      column: () => columnOrder.itemProps(id),
      columnHandle: () => columnOrder.handleProps(id),
    }[kind]();
    ref(element);
  });
  const press = useStableCallback((event: ReactPointerEvent<HTMLElement>, id: string) => {
    if (cells.some(({ ids }) => ids.length > MANY)) setIsHeld(true);
    order.itemProps(id).onPointerDown?.(event);
  });
  const onHandle = useStableCallback(
    (event: SyntheticEvent<HTMLElement>, kind: Kind, id: string) => {
      const isCard = kind === "cardHandle";
      const { onPointerDown, onMouseDown, onKeyDown } = (isCard ? order : columnOrder).handleProps(
        id,
      );
      if (event.type === "pointerdown") onPointerDown?.(event as ReactPointerEvent<HTMLElement>);
      if (event.type === "mousedown") onMouseDown?.(event as never);
      if (event.type !== "keydown") return;
      if (isCard) keyed.current = cells.find(({ ids }) => ids.includes(id))?.lane;
      onKeyDown?.(event as KeyboardEvent<HTMLElement>);
      keyed.current = null;
    },
  );
  const open = useStableCallback((id: string) => {
    const card = byId.get(id);
    if (card) onCardOpen?.(card);
  });
  const fold = useStableCallback((id: string) =>
    setFolded((now) => (now.includes(id) ? now.filter((one) => one !== id) : [...now, id])),
  );
  const columnOf = useStableCallback((id: string) => elements.current.get(`column ${id}`));
  const [menus] = useState(() => ({
    cardMenu: BaseMenu.createHandle<string>(),
    columnMenu: BaseMenu.createHandle<string>(),
  }));

  /** Straight on, in its lane or in its column: all cells would make a menu of lanes times columns. */
  const movesOf = (id: string): DragOrderChoice[] => {
    const own = cells.find(({ ids }) => ids.includes(id));
    return order.moves(id).flatMap((move) => {
      const cell = cells.find(({ key }) => move.key === `group:${key}`);
      if (!cell && sorted) return [];
      if (!cell?.lane || !own) return [move];
      if (cell.lane === own.lane) return [{ ...move, label: words.toGroup(cell.column.label) }];
      if (cell.column === own.column) return [{ ...move, label: words.toGroup(cell.lane.label) }];
      return [];
    });
  };

  // ---- Drawing.

  // The same elements as before while nothing but a drag has changed, so React passes over them.
  const drawn = useMemo(
    () =>
      rows.map(({ lane, cells }) => {
        const given = lane && lanes?.find(({ id }) => id === lane.id);
        return cells.map(({ key, column, cards }) => (
          <Fragment key={key}>{children(column, cards, given)}</Fragment>
        ));
      }),
    [rows, lanes, children],
  );
  const template: CSSProperties = {
    gridTemplateColumns: heads
      .map(({ column: { id } }) => (folded.includes(id) ? "3rem" : "var(--glowyx-kanban-track)"))
      .join(" "),
  };
  const { ref: setColumns } = columnOrder.groupProps("columns");
  const setBox = useMergedRefs<HTMLElement>(scroller, lanes ? undefined : setColumns);
  const Heading = `h${headingLevel}` as "h3";

  const board = usePart(
    "div",
    "kanban",
    "group/kanban @container/kanban relative flex max-h-[80svh] w-full min-w-0 flex-col text-foreground print:h-auto! print:max-h-none!",
    {
      ...props,
      style: { "--glowyx-kanban-column": columnWidth, ...style } as CSSProperties,
      children: (
        <>
          <BeforeChange
            layout={held?.layout ?? live}
            onChange={() => {
              if (!isOwn.current) glide();
            }}
          />
          <ColumnTabs
            cells={heads}
            label={words.columns}
            isLoading={loading}
            scroller={scroller}
            columnOf={columnOf}
          />
          {lanes ? (
            <Box label={label} boxRef={setBox} className="flex flex-col gap-4 overflow-auto pt-0">
              {rows.map((row, at) => {
                const grid = (
                  <div
                    ref={row.part === "head" ? setColumns : undefined}
                    data-slot={row.part === "head" ? "kanban-heads" : "kanban-lane-cells"}
                    className={cn(
                      gridClasses,
                      row.part === "head" && "sticky top-0 z-10 pt-1 print:static",
                    )}
                    style={template}
                  >
                    <RowContext.Provider value={row}>{drawn[at]}</RowContext.Provider>
                  </div>
                );
                if (!row.lane) return <Fragment key="head">{grid}</Fragment>;
                const count = row.cells.reduce((sum, { ids }) => sum + ids.length, 0);
                const id = `${laneId}-${at}`;
                return (
                  // biome-ignore lint/a11y/useSemanticElements: a fieldset has a border and a legend of its own, and holds fields
                  <div
                    key={row.lane.id ?? "other"}
                    role="group"
                    aria-labelledby={id}
                    data-slot="kanban-lane"
                    className="flex w-min min-w-full shrink-0 flex-col gap-2 print:w-full print:min-w-0"
                  >
                    <div
                      data-slot="kanban-lane-header"
                      className="sticky start-0 flex w-fit items-center gap-2 px-1"
                    >
                      <Heading
                        id={id}
                        data-slot="kanban-lane-label"
                        className="wrap-anywhere m-0 font-medium text-sm"
                      >
                        {row.lane.label}
                      </Heading>
                      <Count count={count} words={words} />
                    </div>
                    {grid}
                  </div>
                );
              })}
            </Box>
          ) : (
            <Box label={label} boxRef={setBox} className="flex overflow-x-auto overflow-y-hidden">
              <div data-slot="kanban-columns" className={gridClasses} style={template}>
                <RowContext.Provider value={rows[0] as Row}>{drawn[0]}</RowContext.Provider>
              </div>
            </Box>
          )}
          {movesCards && (
            <MoveMenu
              handle={menus.cardMenu}
              align="end"
              movesOf={movesOf}
              nowhere={words.nowhere}
            />
          )}
          {movesColumns && (
            <MoveMenu
              handle={menus.columnMenu}
              align="start"
              movesOf={columnOrder.moves}
              nowhere={words.nowhere}
            />
          )}
          {loading && (
            <span data-slot="kanban-loading" className="sr-only">
              {words.loading}
            </span>
          )}
          {order.region}
          {columnOrder.region}
          {region}
        </>
      ),
    },
    useMergedRefs<HTMLElement>(ref, root),
    {
      role: "group",
      "aria-label": label,
      "aria-busy": loading || undefined,
      "data-size": size,
      "data-surface": surface,
      "data-dragging": dragged === undefined ? undefined : "",
    },
  );

  return (
    <BoardProvider
      value={{
        ...{ words, size, surface, headingLevel, isOff, movesCards, movesColumns },
        ...{ collapsible, folded: collapsible ? folded : none, isLoading: loading },
        ...{ opens: onCardOpen !== undefined, scroller: lanes ? scroller : undefined },
        ...menus,
        ...{ labelOf, attach, press, onHandle, open, fold },
      }}
    >
      <DragProvider
        value={{ over: order.dragging?.over.group, refused: held?.refused ?? none, isHeld, moved }}
      >
        {board}
      </DragProvider>
    </BoardProvider>
  );
  // forwardRef drops the type parameters, which tie the functions to your own cards and columns.
}) as unknown as <
  Card extends KanbanCardData = KanbanCardData,
  Column extends KanbanColumnData = KanbanColumnData,
>(
  props: KanbanProps<Card, Column> & RefAttributes<HTMLElement>,
) => ReactElement;

// ---- A column.

/** The number of cards. Over the limit it is a warning, by a sign and by words as well as by its colour. */
function Count({
  count,
  limit,
  words,
}: {
  count: number;
  limit?: number | undefined;
  words: KanbanLabels;
}) {
  const isOver = limit !== undefined && count > limit;
  return (
    <Badge
      data-slot="kanban-count"
      variant={isOver ? "warning" : "secondary"}
      data-over-limit={isOver ? "" : undefined}
    >
      {isOver && <TriangleAlertIcon aria-hidden="true" />}
      <span aria-hidden="true">{limit === undefined ? count : `${count}/${limit}`}</span>
      <span data-slot="kanban-count-words" className="sr-only">
        {words.count(count, limit)}
      </span>
    </Badge>
  );
}

const columnClasses = {
  base: [
    "group/kanban-column relative flex min-h-0 min-w-0 flex-col rounded-(--glowyx-kanban-radius,var(--glowyx-radius-card,--theme(--radius-xl))) @max-[40rem]/kanban:snap-start",
    "transition-[background-color,opacity] duration-150 motion-reduce:transition-none data-refused:opacity-40",
    "data-over:outline-2 data-over:outline-primary/50 data-over:-outline-offset-2 data-over:outline-solid",
    "print:break-inside-avoid",
    // A column that is dragged by its handle.
    "data-dragging:bg-popover data-dragging:shadow-[shadow:var(--glowyx-shadow-drag,var(--popup-shadow,0_12px_32px_oklch(0.18_0.02_265_/_0.2)))]",
  ].join(" "),
  surface: {
    // Forced colours leave no tint, and an empty column would be nowhere.
    tinted:
      "bg-muted/50 forced-colors:border-(length:--glowyx-line,1px) forced-colors:border-border",
    outlined: "border-(length:--glowyx-line,1px) border-border",
    plain: "",
  },
  /** Above the lanes, where the cards scroll through behind it. */
  head: {
    tinted: "bg-muted forced-colors:border-(length:--glowyx-line,1px) forced-colors:border-border",
    outlined: "border-(length:--glowyx-line,1px) border-border bg-background",
    plain: "bg-background",
  },
  /** Only its header shows: it is folded, or its cards are in the lanes below. */
  alone: "[&>:not([data-slot=kanban-column-header],:has([data-slot=kanban-column-header]))]:hidden",
};

export interface KanbanColumnOwnProps {
  /** The `id` of the column. */
  value: string;
}

export type KanbanColumnProps = KanbanColumnOwnProps & PartProps<"div">;

/** One column: a KanbanColumnHeader, the KanbanCards, and a KanbanAdd if people can add some. */
export const KanbanColumn = forwardRef<HTMLElement, KanbanColumnProps>(function KanbanColumn(
  { value, children, ...props },
  ref,
) {
  const { surface, folded } = useBoard("KanbanColumn");
  const { over, refused } = useDrag("KanbanColumn");
  const { part, cells } = useContext(RowContext);
  const cell = cells.find(({ column }) => column.id === value);
  if (!cell) throw new Error(`KanbanColumn: "${value}" isn't the id of a column of this Kanban.`);
  const isFolded = folded.includes(value);
  const isHead = part === "head";
  const setColumn = useAttach("column", value);
  const setCards = useAttach("cards", cell.key);
  return usePart(
    "div",
    "kanban-column",
    cn(
      columnClasses.base,
      columnClasses[isHead ? "head" : "surface"][surface],
      (isHead || isFolded) && columnClasses.alone,
      part === "lane" && "min-h-14",
    ),
    {
      ...props,
      children: <ViewProvider value={{ cell, part, isFolded }}>{children}</ViewProvider>,
    },
    useMergedRefs<HTMLElement>(
      ref,
      part === "lane" ? undefined : setColumn,
      // A folded one takes cards itself, at its end.
      isFolded && !isHead ? setCards : undefined,
    ),
    {
      // Named by its data and not by its heading, which a column may leave out.
      ...(!isHead && { role: "group", "aria-label": cell.column.label }),
      "data-column": value,
      "data-collapsed": isFolded ? "" : undefined,
      "data-over": over === cell.key ? "" : undefined,
      "data-refused": refused.includes(cell.key) ? "" : undefined,
    },
  );
});

export interface KanbanColumnHeaderOwnProps {
  /** The colour of the dot before the name. Without it there is none. */
  tone?: Tone | undefined;
  /** Takes the place of the number of cards, as when only some of them are loaded. `null` shows none. */
  count?: number | null | undefined;
  /** What stands at the end, such as a menu. */
  children?: ReactNode | undefined;
}

export type KanbanColumnHeaderProps = KanbanColumnHeaderOwnProps &
  Omit<PartProps<"div">, keyof KanbanColumnHeaderOwnProps>;

/** The name of a column with the number of its cards. It stays while the cards scroll. */
export const KanbanColumnHeader = forwardRef<HTMLElement, KanbanColumnHeaderProps>(
  function KanbanColumnHeader({ tone, count, children, ...props }, ref) {
    const {
      words,
      headingLevel,
      movesColumns,
      isLoading,
      collapsible,
      columnMenu,
      fold,
      onHandle,
    } = useBoard("KanbanColumnHeader");
    const { moved } = useDrag("KanbanColumnHeader");
    const { cell, part, isFolded } = useView("KanbanColumnHeader");
    const { id, label, limit } = cell.column;
    const number = count === undefined ? cell.ids.length : count;
    const Heading = `h${headingLevel}` as "h3";
    const setHandle = useAttach("columnHandle", id);
    // A card that has gone into a folded column can't take the focus. Its button does.
    const setStandIn = useAttach("cardHandle", moved ?? "");
    const holds = isFolded && moved !== undefined && cell.ids.includes(moved);
    const toggle = useMergedRefs<HTMLElement>(holds ? setStandIn : undefined);

    const header = usePart(
      "div",
      "kanban-column-header",
      isFolded
        ? "flex min-h-0 flex-1 flex-col items-center gap-2 py-1.5"
        : "flex min-h-11 shrink-0 items-center gap-2 py-1.5 ps-3 pe-1.5",
      {
        ...props,
        children: (
          <>
            {movesColumns && !isFolded && (
              <MenuTrigger
                handle={columnMenu as BaseMenu.Handle<unknown>}
                payload={id}
                ref={setHandle as RefCallback<HTMLButtonElement>}
                data-slot="kanban-column-handle"
                aria-label={words.handle(label)}
                className={cn(handleClasses, "-ms-1.5")}
                onPointerDown={(event) => onHandle(event, "columnHandle", id)}
                onMouseDown={(event) => onHandle(event, "columnHandle", id)}
                onKeyDown={(event) => onHandle(event, "columnHandle", id)}
              >
                <GripVerticalIcon aria-hidden="true" />
              </MenuTrigger>
            )}
            {tone && (
              <span
                data-slot="kanban-column-dot"
                aria-hidden="true"
                className={cn(
                  "size-2 shrink-0 rounded-full bg-(--glowyx-tone) forced-colors:bg-[CanvasText]",
                  toneRing[tone],
                )}
              />
            )}
            <Heading
              data-slot="kanban-column-label"
              className={cn(
                "m-0 min-w-0 font-medium text-sm",
                isFolded
                  ? "order-last min-h-0 truncate [writing-mode:vertical-rl]"
                  : "wrap-anywhere line-clamp-2",
                isFolded && part === "head" && "sr-only",
              )}
            >
              {label}
            </Heading>
            {number !== null && !isLoading && <Count count={number} limit={limit} words={words} />}
            <div
              data-slot="kanban-column-actions"
              className={cn(
                "flex shrink-0 items-center",
                isFolded ? "order-first [&>:not([data-slot=kanban-toggle])]:hidden" : "ms-auto",
              )}
            >
              {children}
              {collapsible && (
                <Button
                  ref={toggle}
                  data-slot="kanban-toggle"
                  variant="ghost"
                  size="icon-sm"
                  aria-expanded={!isFolded}
                  aria-label={(isFolded ? words.expand : words.collapse)(label)}
                  // The whole strip opens it.
                  className={cn(isFolded && "after:absolute after:inset-0")}
                  onClick={() => fold(id)}
                >
                  {isFolded ? (
                    <ChevronsLeftRightIcon aria-hidden="true" />
                  ) : (
                    <ChevronsRightLeftIcon aria-hidden="true" />
                  )}
                </Button>
              )}
            </div>
          </>
        ),
      },
      ref,
    );
    return part === "lane" ? null : header;
  },
);

// ---- The cards of a column.

/** What a card gets from its list when only some are drawn: how to measure it, and the room above it. */
const SlotContext = createContext<{
  measure?: ((element: Element | null) => void) | undefined;
  gap: number;
}>({ gap: 0 });

/** Keeps what it tells a card the same, so that the others aren't drawn again when the list scrolls. */
const Slot = memo(function Slot({
  measure,
  gap,
  children,
}: {
  measure: ((element: Element | null) => void) | undefined;
  gap: number;
  children: ReactNode;
}) {
  const value = useMemo(() => ({ measure, gap }), [measure, gap]);
  return <SlotContext.Provider value={value}>{children}</SlotContext.Provider>;
});

/** The height of a card with a title and one line below, with the room to the next. Only a first guess. */
const guesses = { sm: 72, md: 88, lg: 108 };

export interface KanbanCardsOwnProps {
  /** A KanbanCard for each of the cards that Kanban gave you, in the same order. */
  children?: ReactNode | undefined;
  /** What stands here while there are none. Default "No cards". */
  empty?: ReactNode | undefined;
}

export type KanbanCardsProps = KanbanCardsOwnProps &
  Omit<PartProps<"div">, keyof KanbanCardsOwnProps>;

/** The list of cards. It scrolls below the header, and takes what is dropped in the column. */
export const KanbanCards = forwardRef<HTMLElement, KanbanCardsProps>(function KanbanCards(
  { children, empty, ...props },
  ref,
) {
  const { words, size, isLoading, scroller } = useBoard("KanbanCards");
  const { isHeld, moved } = useDrag("KanbanCards");
  const { cell, part, isFolded } = useView("KanbanCards");
  const { ids } = cell;
  const box = useRef<HTMLElement>(null);
  const setCards = useAttach("cards", cell.key);
  const isHidden = part === "head" || isFolded;
  const merged = useMergedRefs<HTMLElement>(ref, box, setCards);
  const stop = useScrollStop(box, cell.name);

  const all = useMemo(() => Children.toArray(children), [children]);
  // With other children than the cards nobody knows which one stands where.
  const isLong = !isHidden && all.length > MANY && all.length === ids.length;
  const [focused, setFocused] = useState<string>();
  const [kept, setKept] = useState<readonly [from: number, to: number] | null>(null);
  const keep = [moved, focused].flatMap((id) => (id === undefined ? [] : [ids.indexOf(id)]));
  if (kept) for (let at = kept[0]; at <= kept[1]; at += 1) keep.push(at);
  const {
    items: near,
    before,
    after,
    scrollToIndex,
  } = useVirtualRows({
    count: isLong ? ids.length : 0,
    getKey: (index) => ids[index] ?? index,
    estimate: guesses[size],
    scroller: scroller ?? box,
    keep,
  });
  // useDragOrder measures the cards when a drag begins, and from then on they have to stay.
  const [first, last] = [near[0], near.at(-1)];
  if (isHeld !== (kept !== null) && first && last) {
    setKept(isHeld ? [Math.max(0, first.index - MORE), last.index + MORE] : null);
  }

  // What was added here comes into view, wherever its owner has put it.
  const known = useRef(ids);
  useEffect(() => {
    const before = new Set(known.current);
    known.current = ids;
    const field = box.current?.parentElement?.querySelector("[data-slot=kanban-add] textarea");
    if (!field || field !== document.activeElement) return;
    const fresh = ids.findIndex((id) => !before.has(id));
    if (fresh < 0) return;
    const items = box.current?.querySelectorAll("[data-slot=kanban-item]");
    if (isLong) scrollToIndex(fresh, { align: "nearest" });
    else items?.item(fresh)?.scrollIntoView?.({ block: "nearest" });
  }, [ids, isLong, scrollToIndex]);

  const shown = isLong ? near : all.map((_, index) => ({ index, gap: 0, measure: undefined }));
  const list = usePart(
    "div",
    "kanban-cards",
    cn(
      "relative flex min-h-0 flex-1 flex-col px-2 pt-1 print:overflow-visible",
      stopClasses,
      // Its own box, but not among lanes, where all scroll together.
      !scroller &&
        "overflow-y-auto [scrollbar-color:var(--input)_transparent] [scrollbar-width:thin]",
      part === "lane" && "pt-2",
    ),
    {
      ...props,
      onFocus: (event: FocusEvent<HTMLDivElement>) => {
        props.onFocus?.(event);
        const item = (event.target as Element).closest<HTMLElement>("[data-slot=kanban-item]");
        if (isLong) setFocused(item?.dataset.motionKey);
      },
      children: isLoading ? (
        <div data-slot="kanban-placeholders" className="flex flex-col gap-2 pb-2">
          {["h-24", "h-16", "h-20"].map((height) => (
            <Skeleton key={height} className={cn("rounded-lg", height)} />
          ))}
        </div>
      ) : all.length === 0 ? (
        <p
          data-slot="kanban-empty"
          className="wrap-anywhere m-0 my-auto px-2 pt-2 pb-4 text-center text-muted-foreground text-sm"
        >
          {empty ?? words.empty}
        </p>
      ) : (
        <ul
          // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without marks for no list
          role="list"
          data-slot="kanban-list"
          className="m-0 flex list-none flex-col p-0"
          style={isLong ? { paddingTop: before, paddingBottom: after } : undefined}
        >
          {shown.map(({ index, gap, measure }) => {
            const child = all[index];
            const key = isValidElement(child) ? child.key : index;
            return (
              <Slot key={key} gap={gap} measure={measure}>
                {child}
              </Slot>
            );
          })}
        </ul>
      ),
    },
    merged,
    stop,
  );
  return isHidden ? null : list;
});

// ---- A card.

/** Quiet until the pointer or the focus is on the card. Where nothing hovers, as on a phone, it always shows. */
const quiet =
  "[@media(hover:hover)]:[&:not(:focus-visible,[data-popup-open],[data-slot=kanban-item]:is(:hover,[data-dragging])_*)]:opacity-0";

const handleClasses = [
  "flex size-6 shrink-0 cursor-(--glowyx-cursor-drag,grab) touch-none select-none items-center justify-center rounded-sm border-0 bg-transparent p-0 text-muted-foreground",
  "transition-[color,background-color,opacity] duration-150 motion-reduce:transition-none [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  "hover:bg-muted hover:text-foreground data-popup-open:bg-muted data-popup-open:text-foreground",
  "focus-visible:text-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
  "print:hidden",
].join(" ");

const cardClasses = {
  base: [
    "wrap-anywhere flex flex-col rounded-(--glowyx-kanban-card-radius,--theme(--radius-lg)) border-(length:--glowyx-line,1px) border-border bg-card text-card-foreground shadow-xs",
    "transition-[border-color] duration-150 motion-reduce:transition-none",
    // useDragOrder moves the item around it, so what lifts the card is only its look.
    "group-data-dragging/kanban-item:border-transparent group-data-dragging/kanban-item:bg-popover group-data-dragging/kanban-item:text-popover-foreground group-data-dragging/kanban-item:ring-2 group-data-dragging/kanban-item:ring-primary/40",
    "group-data-dragging/kanban-item:shadow-[shadow:var(--glowyx-shadow-drag,var(--popup-shadow,0_12px_32px_oklch(0.18_0.02_265_/_0.2)))]",
    "forced-colors:group-data-dragging/kanban-item:border-[Highlight]",
  ].join(" "),
  size: {
    sm: "gap-1.5 p-(--glowyx-kanban-card-pad,--spacing(2)) text-[0.8125rem]",
    md: "gap-2 p-(--glowyx-kanban-card-pad,--spacing(3)) text-sm",
    lg: "gap-2.5 p-(--glowyx-kanban-card-pad,--spacing(4)) text-base",
  },
};

export interface KanbanCardOwnProps {
  /** The `id` of the card. */
  value: string;
  /** What it is about. After four lines it is cut off. */
  title: ReactNode;
  /** The address of the card's own page. Its title is then a link, and a press anywhere on the card follows it. */
  href?: string | undefined;
  /** What stands below the title. */
  children?: ReactNode | undefined;
}

export type KanbanCardProps = KanbanCardOwnProps & Omit<PartProps<"div">, keyof KanbanCardOwnProps>;

/** One card, with a handle that moves it. */
export const KanbanCard = forwardRef<HTMLElement, KanbanCardProps>(function KanbanCard(
  { value, title, href, className, children, ...props },
  ref,
) {
  const { words, size, movesCards, opens, labelOf, cardMenu, press, onHandle, open } =
    useBoard("KanbanCard");
  const { measure, gap } = useContext(SlotContext);
  const item = useMergedRefs<HTMLElement>(useAttach("card", value), measure);
  const setHandle = useAttach("cardHandle", value);
  const titleClasses = "line-clamp-4 min-w-0 flex-1 text-start font-medium leading-snug";
  return (
    <li
      ref={item}
      data-slot="kanban-item"
      data-motion-key={value}
      className={cn(
        "group/kanban-item pb-2 [overflow-anchor:none] print:break-inside-avoid",
        movesCards &&
          "cursor-(--glowyx-cursor-drag,grab) select-none [-webkit-touch-callout:none] data-dragging:cursor-grabbing",
      )}
      style={gap > 0 ? { marginTop: gap } : undefined}
      onPointerDown={movesCards ? (event) => press(event, value) : undefined}
    >
      <LinkArea
        data-slot="kanban-card"
        {...props}
        ref={ref}
        className={cn(
          cardClasses.base,
          cardClasses.size[size],
          (href !== undefined || opens) && "hover:border-input",
          className,
        )}
      >
        <div data-slot="kanban-card-head" className="flex items-start gap-1">
          {href !== undefined ? (
            <LinkOverlay href={href} className={titleClasses}>
              {title}
            </LinkOverlay>
          ) : opens ? (
            <LinkOverlay
              render={<button type="button" />}
              className={cn(titleClasses, "border-0 bg-transparent p-0")}
              onClick={() => open(value)}
            >
              {title}
            </LinkOverlay>
          ) : (
            <span data-slot="kanban-card-title" className={titleClasses}>
              {title}
            </span>
          )}
          {movesCards && (
            <MenuTrigger
              handle={cardMenu as BaseMenu.Handle<unknown>}
              payload={value}
              ref={setHandle as RefCallback<HTMLButtonElement>}
              data-slot="kanban-handle"
              aria-label={words.handle(labelOf(value))}
              className={cn(handleClasses, quiet, "-my-0.5 -me-1")}
              onPointerDown={(event) => onHandle(event, "cardHandle", value)}
              onMouseDown={(event) => onHandle(event, "cardHandle", value)}
              onKeyDown={(event) => onHandle(event, "cardHandle", value)}
            >
              <GripVerticalIcon aria-hidden="true" />
            </MenuTrigger>
          )}
        </div>
        {children}
      </LinkArea>
    </li>
  );
});

// ---- A new card.

export interface KanbanAddOwnProps {
  /**
   * Gets the column's id, the text, and with lanes the lane's id. Return a promise to keep the text in the field until the
   * card is saved, and after a refusal too.
   */
  onAdd: (column: string, text: string, lane: string | undefined) => unknown;
  /** The words on the button. Default "Add a card". */
  children?: ReactNode | undefined;
}

export type KanbanAddProps = KanbanAddOwnProps & Omit<PartProps<"div">, keyof KanbanAddOwnProps>;

/** A button at the foot of a column that turns into a field. Enter adds what is in it, and the next one can be typed. */
export const KanbanAdd = forwardRef<HTMLElement, KanbanAddProps>(function KanbanAdd(
  { onAdd, children, ...props },
  ref,
) {
  const { words, isOff } = useBoard("KanbanAdd");
  const { cell, part, isFolded } = useView("KanbanAdd");
  const { column, lane, name } = cell;
  const id = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const [state, setState] = useState<"closed" | "open" | "left">("closed");
  const [text, setText] = useState("");
  const { announce, region } = useAnnounce({ delay: 100 });
  const { run, pending, error, reset } = useAsyncAction(async (_, title: string) => {
    await onAdd(column.id, title, lane?.id);
  });
  const failed = error !== null && !pending;

  const add = async () => {
    const title = text.trim();
    if (!title || pending) return;
    const { ok } = await run(title);
    if (!ok) return;
    setText("");
    field.current?.focus();
    announce(words.added(title));
  };

  const root = usePart(
    "div",
    "kanban-add",
    "relative flex shrink-0 flex-col gap-2 p-2 pt-0 text-sm print:hidden",
    {
      ...props,
      onBlur: (event: FocusEvent<HTMLDivElement>) => {
        props.onBlur?.(event);
        // Not when only the window has lost the focus.
        const { activeElement } = document;
        const goes = !event.currentTarget.contains(event.relatedTarget);
        if (goes && activeElement !== field.current && !text.trim() && !pending) setState("closed");
      },
      children: (
        <>
          {state !== "open" || isOff ? (
            <button
              type="button"
              // biome-ignore lint/a11y/noAutofocus: it takes the focus back from the field that was closed
              autoFocus={state === "left"}
              data-slot="kanban-add-button"
              aria-label={children === undefined ? words.addTo(name) : undefined}
              disabled={isOff}
              className="flex min-h-8 w-full cursor-(--glowyx-cursor-action,pointer) items-center gap-2 rounded-lg border-0 bg-transparent px-2 text-start text-muted-foreground transition-[color,background-color] duration-150 hover:bg-foreground/5 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none forced-colors:disabled:text-[GrayText] forced-colors:disabled:opacity-100"
              onClick={() => setState("open")}
            >
              <PlusIcon
                data-slot="kanban-add-icon"
                aria-hidden="true"
                className="size-4 shrink-0"
              />
              {children ?? words.add}
            </button>
          ) : (
            <>
              <Textarea
                ref={field}
                // Whoever pressed the button wants to type.
                autoFocus
                autoGrow
                rows={2}
                enterKeyHint="done"
                autoComplete="off"
                aria-label={words.addTo(name)}
                aria-describedby={failed ? id : undefined}
                aria-busy={pending || undefined}
                // It keeps the focus while the card is on its way.
                readOnly={pending}
                value={text}
                className="min-h-16 resize-none"
                onChange={(event) => {
                  // A title is one line, also when several were pasted.
                  setText(event.currentTarget.value.replace(/\s*[\r\n]+\s*/g, " "));
                  if (failed) reset();
                }}
                onKeyDown={(event) => {
                  // The Enter that ends a Japanese or Chinese word adds nothing. Safari tells only by 229.
                  if (event.nativeEvent.isComposing || event.keyCode === 229) return;
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void add();
                  }
                  if (event.key === "Escape") {
                    // A dialog around the board stays open. What was typed is there again next time.
                    event.preventDefault();
                    event.stopPropagation();
                    setState("left");
                  }
                }}
              />
              <div data-slot="kanban-add-actions" className="flex gap-2">
                <Button size="sm" loading={pending} onClick={() => void add()}>
                  {words.save}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setText("");
                    reset();
                    setState("left");
                  }}
                >
                  {words.cancel}
                </Button>
              </div>
            </>
          )}
          <div data-slot="kanban-add-alert" role="alert" className="contents">
            {failed && state === "open" && (
              <p id={id} data-slot="kanban-add-failed" className="m-0 text-destructive">
                {words.failed}
              </p>
            )}
          </div>
          {region}
        </>
      ),
    },
    ref,
  );
  return part === "head" || isFolded ? null : root;
});
