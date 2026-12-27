"use client";

import { cn } from "cn";
import { ChevronRightIcon, GripVerticalIcon } from "lucide-react";
import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  memo,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useLayoutMotion } from "../../hooks/use-layout-motion.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { type TreeDragPoint, useSortableTreeDrag } from "../../hooks/use-sortable-tree-drag.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import {
  choicesFor,
  countBelow,
  hasChoice,
  mapTree,
  placeBetween,
  rowsWithout,
  rulesFor,
  type TreeMoveChoice,
  type TreeMoveKey,
  type TreePlace,
} from "../../lib/sortable-tree-places.js";
import { flattenTree, moveNode, type TreeRow } from "../../lib/tree-data.js";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "./menu.js";

/** What a Sortable Tree needs to know of a node. Whatever else is in yours stays there. */
export interface SortableTreeNode {
  /** No other node of the tree has it. */
  id: string;
  children?: readonly SortableTreeNode[] | undefined;
}

/** One change: where a node was, and where it is now. The two swapped take it back. */
export interface SortableTreeMove {
  id: string;
  /** The id of its parent now, `null` at the top. */
  parent: string | null;
  /** Its place among its siblings, from 0. */
  index: number;
  from: { parent: string | null; index: number };
}

/** How a node stands, for what draws its row. */
export interface SortableTreeState {
  /** 1 at the top. */
  level: number;
  /** Its place among its siblings, from 1. */
  position: number;
  /** The id of its parent, `null` at the top. */
  parent: string | null;
  hasChildren: boolean;
  /** Whether its children show. */
  open: boolean;
  dragging: boolean;
}

/** All words that a Sortable Tree writes. */
export interface SortableTreeLabels {
  /** Names a handle. */
  handle: (item: string) => string;
  /** Names the children of a node, and the arrow that shows them. */
  children: (item: string) => string;
  /** The entries of the menu. */
  up: string;
  down: string;
  first: string;
  last: string;
  into: (item: string) => string;
  /** Only there when the rules refuse the next steps, as are more of `into`. */
  toTop: string;
  outOf: (item: string) => string;
  /** What a screen reader says after a move. `parent` is missing at the top. */
  moved: (move: {
    item: string;
    parent: string | undefined;
    position: number;
    count: number;
  }) => string;
}

const defaultLabels: SortableTreeLabels = {
  handle: (item) => `Move ${item}`,
  children: (item) => `Inside ${item}`,
  up: "Move up",
  down: "Move down",
  first: "Move to the start",
  last: "Move to the end",
  into: (item) => `Move inside ${item}`,
  toTop: "Move to the top level",
  outOf: (item) => `Move out of ${item}`,
  moved: ({ item, parent, position, count }) =>
    `${item}, now ${parent === undefined ? "at the top level" : `inside ${parent}`}, ${position} of ${count}`,
};

type Size = "sm" | "md" | "lg";

export interface SortableTreeOwnProps<Node extends SortableTreeNode = SortableTreeNode> {
  /** The nodes at the top, each with its `children`. Use it with `onValueChange`. */
  value?: readonly Node[] | undefined;
  /** The tree at the start, when it keeps it itself. */
  defaultValue?: readonly Node[] | undefined;
  /** Called once for each move with the new tree. What didn't change in it is the same object. */
  onValueChange?: ((value: Node[]) => void) | undefined;
  /** Called after `onValueChange` with what moved: for a server, or for an undo. */
  onMove?: ((move: SortableTreeMove) => void) | undefined;
  /** What the tree holds, for screen readers. */
  label: string;
  /** What people call a node. It names the handle, and is said after a move. Default: its `label`, else its id. */
  getItemLabel?: ((node: Node) => string) | undefined;
  /** Draws what is in a row. Default: the node's name. */
  children?: ((node: Node, state: SortableTreeState) => ReactNode) | undefined;
  /** The most levels. A branch is only let in where all of it fits. Default: no limit. */
  maxDepth?: number | undefined;
  /**
   * Whether a node may stand in `parent`, which is `null` at the top, at `index`. It is asked before a
   * place is offered, so nobody drops where it answers `false`.
   */
  canMove?: ((node: Node, parent: Node | null, index: number) => boolean) | undefined;
  /** Shows an arrow that folds the children of a node away. Default `false`. */
  collapsible?: boolean | undefined;
  /** The ids of the nodes whose children show, for a `collapsible` one. */
  expanded?: readonly string[] | undefined;
  /** Those at the start. Default: all. */
  defaultExpanded?: readonly string[] | undefined;
  onExpandedChange?: ((expanded: string[]) => void) | undefined;
  /**
   * What a pointer takes hold of: the `"handle"`, or the whole `"item"`. A finger then rests on a row
   * for a moment, so that it can still scroll. The handle stays, for the menu and the keyboard.
   * Default `"handle"`.
   */
  handle?: "handle" | "item" | undefined;
  /** `"lines"` joins the rows in one box, `"separated"` makes each a card. Default `"lines"`. */
  variant?: "lines" | "separated" | undefined;
  /** The room in a row, and the size of its handle: 24, 32 or 36 px. Default `"md"`. */
  size?: Size | undefined;
  /** How far each level stands in, in px. A pointer goes as far sideways for a level. Default `24`. */
  indent?: number | undefined;
  /** Nothing can be moved. What is in the rows stays in use. Default `false`. */
  disabled?: boolean | undefined;
  /** Shown while there is nothing in the tree. */
  empty?: ReactNode | undefined;
  /** The words, for another language. */
  labels?: Partial<SortableTreeLabels> | undefined;
}

export type SortableTreeProps<Node extends SortableTreeNode = SortableTreeNode> =
  SortableTreeOwnProps<Node> &
    Omit<PartProps<"div">, keyof SortableTreeOwnProps | "onChange" | "render">;

const rowClasses = {
  base: "group/sortable-tree-row relative flex min-w-0 items-center text-card-foreground wrap-anywhere",
  size: {
    sm: "min-h-8 gap-1 py-0.75 pe-2.5 text-sm",
    md: "min-h-10 gap-1.5 py-1.75 pe-3 text-sm",
    lg: "min-h-13 gap-2 py-2.75 pe-4 text-base",
  },
  variant: {
    lines: "",
    separated:
      "rounded-(--glowyx-sortable-tree-radius,--theme(--radius-md)) border-(length:--glowyx-line,1px) border-border bg-card",
  },
  // A small card beside the pointer, so that the line where it lands and the level of it stay in sight.
  dragging:
    "absolute start-0 top-0 z-10 w-max max-w-[min(100%,16rem)] rounded-(--glowyx-sortable-tree-radius,--theme(--radius-md)) bg-popover text-popover-foreground ring-1 ring-primary/30 shadow-[shadow:var(--popup-shadow,0_12px_32px_oklch(0.18_0.02_265_/_0.2))] forced-colors:outline forced-colors:outline-[Highlight]",
};
/** The room before a handle, and before a text without one. */
const starts: Record<Size, { handle: string; text: string }> = {
  sm: { handle: "0.25rem", text: "0.625rem" },
  md: { handle: "0.375rem", text: "0.75rem" },
  lg: { handle: "0.5rem", text: "1rem" },
};
/** How far down the middle of a row is, and how far apart the cards are, for the lines that join them. */
const joints: Record<Size, { middle: string; gap: string }> = {
  sm: { middle: "1rem", gap: "0.375rem" },
  md: { middle: "1.4375rem", gap: "0.5rem" },
  lg: { middle: "1.8125rem", gap: "0.75rem" },
};
const gaps = { sm: "gap-1.5", md: "gap-2", lg: "gap-3" };
const nestedGaps = { sm: "mt-1.5", md: "mt-2", lg: "mt-3" };

const buttonClasses =
  "flex shrink-0 items-center justify-center rounded-sm border-0 bg-transparent p-0 text-muted-foreground transition-[color,background-color,opacity] duration-150 hover:bg-muted hover:text-foreground focus-visible:text-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring motion-reduce:transition-none [&_svg]:pointer-events-none [&_svg]:size-4";
const handleClasses = {
  base: cn(
    buttonClasses,
    "cursor-(--glowyx-cursor-drag,grab) touch-none select-none group-hover/sortable-tree-row:text-foreground data-popup-open:bg-muted data-popup-open:text-foreground",
    "in-data-dragging:cursor-grabbing in-data-refused:cursor-(--glowyx-cursor-disabled,not-allowed)",
    "disabled:cursor-default disabled:bg-transparent disabled:opacity-50 aria-disabled:cursor-default aria-disabled:bg-transparent",
    // Only the grip is dimmed: the handle keeps the focus, and its ring has to be seen.
    "aria-disabled:[&_svg]:opacity-50 forced-colors:disabled:text-[GrayText] forced-colors:disabled:opacity-100 forced-colors:aria-disabled:text-[GrayText]",
  ),
  // Where nothing hovers, as on a phone, it is always there.
  quiet:
    "[@media(hover:hover)]:[&:not(:focus-visible,[data-popup-open],[data-slot=sortable-tree-row]:is(:hover,[data-dragging])_*)]:opacity-0",
  size: { sm: "size-6", md: "size-8", lg: "size-9" },
};

/** How far the dragged card keeps from the pointer, in px: sideways and down. */
const ASIDE = [12, 8] as const;

/** How long a branch waits under a pointer before it opens, in ms. */
const OPENS_AFTER = 600;

interface Dragged {
  id: string;
  /** Of its row, in px. What it leaves behind stays as high. */
  height: number;
  /** Where it would land. `undefined` where nothing is allowed. */
  place: (TreePlace & { level: number }) | undefined;
  /** Where the line is, in px from the top of the tree. */
  top: number;
}

/** A node with all that its row shows, so that a row in which nothing changes isn't drawn again. */
interface View extends Omit<SortableTreeState, "open" | "dragging"> {
  node: SortableTreeNode;
  isOpen: boolean;
  /** Whether there is nowhere for it to go. */
  isIdle: boolean;
  /** Only while it is dragged. */
  drag: { height: number; isRefused: boolean } | undefined;
  /** What stands in it while it is open. */
  below: readonly View[];
}

const isSameView = (a: View, b: View): boolean =>
  a.node === b.node &&
  a.level === b.level &&
  a.position === b.position &&
  a.parent === b.parent &&
  a.isOpen === b.isOpen &&
  a.isIdle === b.isIdle &&
  a.drag?.height === b.drag?.height &&
  a.drag?.isRefused === b.drag?.isRefused &&
  a.below.length === b.below.length &&
  a.below.every((view, i) => isSameView(view, b.below[i] as View));

const nameOf = (node: SortableTreeNode) => {
  const { label } = node as { label?: unknown };
  return typeof label === "string" ? label : node.id;
};

function useTree(
  {
    value,
    defaultValue = [],
    onValueChange,
    onMove,
    getItemLabel = nameOf,
    maxDepth,
    canMove,
    collapsible = false,
    expanded: expandedProp,
    defaultExpanded,
    onExpandedChange,
    indent = 24,
    disabled = false,
    labels: ownLabels,
  }: SortableTreeOwnProps,
  root: { current: HTMLElement | null },
) {
  const labels = useMemo(() => ({ ...defaultLabels, ...ownLabels }), [ownLabels]);
  const [nodes, setNodes] = useControllableState<readonly SortableTreeNode[]>({
    value,
    defaultValue,
    onValueChange: (next) => onValueChange?.(next as SortableTreeNode[]),
  });
  // `null` is all of them: a tree that is loaded later opens as well.
  const [ownExpanded, setExpanded] = useControllableState<readonly string[] | null>({
    value: expandedProp,
    defaultValue: defaultExpanded ?? null,
    onValueChange: (next) => onExpandedChange?.([...(next ?? [])]),
    name: "expanded",
  });
  const expanded: readonly string[] | true = collapsible ? (ownExpanded ?? true) : true;
  const map = useMemo(() => mapTree(nodes), [nodes]);
  const rows = flattenTree(nodes, { expanded });
  const rules = useMemo(() => ({ maxDepth, canMove }), [maxDepth, canMove]);
  const idle = useMemo(
    () =>
      new Set(disabled ? [] : [...map.keys()].filter((id) => !hasChoice(nodes, map, id, rules))),
    [nodes, map, rules, disabled],
  );
  const labelOf = (id: string) => getItemLabel((map.get(id) as TreeRow<SortableTreeNode>).node);

  const [dragged, setDragged] = useState<Dragged | null>(null);
  const [elements] = useState(() => new Map<string, HTMLElement>());
  const { announce, region } = useAnnounce();
  const measure = useLayoutMotion(root, {
    duration: 200,
    skip: (row) => row.hasAttribute("data-dragging"),
  });

  const setOpen = (id: string, open: boolean) => {
    const all =
      expanded === true ? rows.filter((row) => row.isOpen).map((row) => row.id) : expanded;
    if (all.includes(id) !== open) {
      setExpanded(open ? [...all, id] : all.filter((other) => other !== id));
    }
  };

  // ---- A move is done.

  /** A move that the owner hasn't taken over yet, to be told once it has. */
  const untold = useRef<{ id: string; place: TreePlace } | null>(null);
  useEffect(() => {
    const move = untold.current;
    const row = move && map.get(move.id);
    if (!row || row.parent !== move.place.parent || row.position - 1 !== move.place.index) return;
    untold.current = null;
    announce(
      labels.moved({
        item: labelOf(move.id),
        parent: row.parent === null ? undefined : labelOf(row.parent),
        position: row.position,
        count: row.setSize,
      }),
    );
  });

  const commit = (id: string, place: TreePlace, keepFocus: boolean) => {
    const row = map.get(id);
    if (!row || disabled) return;
    const next = moveNode(nodes, id, place.parent, place.index);
    measure();
    flushSync(() => {
      setDragged(null);
      if (next === nodes) return;
      untold.current = { id, place };
      setNodes(next);
      // What has just gone in should be seen in there.
      if (place.parent !== null && expanded !== true) setOpen(place.parent, true);
      onMove?.({
        ...{ id, parent: place.parent, index: place.index },
        from: { parent: row.parent, index: row.position - 1 },
      });
    });
    if (!keepFocus) return;
    const focus = () => {
      const handle = elements
        .get(id)
        ?.querySelector<HTMLElement>("[data-slot=sortable-tree-handle]");
      const active = handle?.ownerDocument.activeElement;
      // In another branch it is another element. Whoever has gone on to something else stays there.
      if (handle && (!active || active === handle.ownerDocument.body)) {
        handle.focus({ preventScroll: true });
      }
    };
    focus();
    // A menu gives the focus back only when it has closed, to a button that may be gone by then.
    requestAnimationFrame(() => requestAnimationFrame(focus));
    elements.get(id)?.scrollIntoView?.({ block: "nearest" });
  };

  const choices = (id: string): TreeMoveChoice[] =>
    disabled || !map.has(id) ? [] : choicesFor(nodes, map, id, rules);
  const wordsFor = ({ key, of }: TreeMoveChoice) =>
    key === "in" || key === "to"
      ? of === undefined
        ? labels.toTop
        : labels.into(labelOf(of))
      : key === "out"
        ? labels.outOf(labelOf(of as string))
        : labels[key];
  /** Makes one of them, as long as it is still possible: the menu may have been open for a while. */
  const choose = (id: string, key: TreeMoveKey, of?: string) => {
    const choice = choices(id).find((each) => each.key === key && (!of || each.of === of));
    if (choice) commit(id, choice.place, true);
  };

  // ---- Dragging.

  const pointer = useRef<TreeDragPoint | null>(null);
  /** The place it was last shown, which a render may not have caught up with when it is let go. */
  const landing = useRef<Dragged["place"]>(undefined);
  const waiting = useRef<{ id: string; timer: ReturnType<typeof setTimeout> } | null>(null);
  const waitOver = (id: string | undefined) => {
    if (waiting.current?.id === id) return;
    clearTimeout(waiting.current?.timer);
    waiting.current = null;
    if (id === undefined) return;
    const timer = setTimeout(() => {
      measure();
      setOpen(id, true);
    }, OPENS_AFTER);
    waiting.current = { id, timer };
  };

  const follow = (id: string) => {
    const element = elements.get(id);
    const point = pointer.current;
    const own = map.get(id);
    const tree = root.current;
    if (!element?.parentElement || !point || !own || !tree) return;
    const rtl = getComputedStyle(tree).direction === "rtl";
    const around = tree.getBoundingClientRect();
    // From where its place in the list is now, which moves when the page scrolls or a branch opens.
    const natural = element.parentElement.getBoundingClientRect();
    const { width } = element.getBoundingClientRect();
    // Inside the tree, or a box that scrolls would grow with it.
    const most = around.right - width;
    const left = rtl
      ? Math.min(Math.max(point.x - ASIDE[0] - width, around.left), most)
      : Math.max(Math.min(point.x + ASIDE[0], most), around.left);
    const origin = rtl ? natural.right - width : natural.left;
    element.style.transform = `translate(${left - origin}px, ${point.y + ASIDE[1] - natural.top}px)`;

    const others = rowsWithout(rows, map, id);
    // An item's place, and not its row's: that one may still be gliding there.
    const boxes = others.map((row) => {
      const each = elements.get(row.id);
      const top = each?.parentElement?.getBoundingClientRect().top;
      if (!each || top === undefined) return undefined;
      const { height } = each.getBoundingClientRect();
      return { top, height, bottom: top + height };
    });
    const below = boxes.findIndex((box) => box && box.top + box.height / 2 > point.y);
    const gap = below < 0 ? others.length : below;
    const over = others.find((_, i) => {
      const box = boxes[i];
      return box && point.y >= box.top && point.y <= box.bottom;
    });
    waitOver(over?.hasChildren && !over.isOpen ? over.id : undefined);

    const level = own.level + Math.round((rtl ? -point.byX : point.byX) / indent);
    const { isAllowed } = rulesFor(map, id, rules);
    const place = placeBetween(nodes, map, others, gap, id, level, isAllowed);
    const [before, after] = [boxes[gap - 1], boxes[gap]];
    // Between two rows, but not in the middle of the hole that the row itself has left there.
    const line = before
      ? after && after.top - before.bottom < natural.height
        ? (before.bottom + after.top) / 2
        : before.bottom + 1
      : Math.min(after?.top ?? natural.top, natural.top);
    landing.current = place;
    const top = Math.round(line - around.top);
    setDragged((last) =>
      !last ||
      (last.top === top &&
        last.place?.level === place?.level &&
        last.place?.parent === place?.parent &&
        last.place?.index === place?.index)
        ? last
        : { ...last, place, top },
    );
  };

  const { press, cancel } = useSortableTreeDrag(root, {
    disabled,
    onStart(id) {
      const box = elements.get(id)?.getBoundingClientRect();
      if (!box) return;
      measure();
      // At once: what is below the branch moves up as it folds, and is measured right after.
      flushSync(() => setDragged({ id, height: box.height, place: undefined, top: 0 }));
    },
    onMove(id, point) {
      pointer.current = point;
      follow(id);
    },
    onEnd(id, dropped) {
      waitOver(undefined);
      pointer.current = null;
      const element = elements.get(id);
      const handle = element?.querySelector("[data-slot=sortable-tree-handle]");
      const hadFocus = handle !== null && handle === handle?.ownerDocument.activeElement;
      const place = landing.current;
      landing.current = undefined;
      if (dropped && place) commit(id, place, hadFocus);
      else {
        // Also called while the tree goes or is drawn, when nothing can be drawn at once.
        measure();
        setDragged(null);
      }
    },
  });

  // Its transform goes with the drag, before anything is measured to let it glide home.
  const lifted = dragged?.id;
  useIsomorphicLayoutEffect(() => {
    const element = lifted === undefined ? undefined : elements.get(lifted);
    return () => void element?.style.removeProperty("transform");
  }, [lifted, elements]);

  // A branch has opened, or the tree is another one now.
  const shape = rows.map((row) => row.id).join("\n");
  const seen = useRef(shape);
  useIsomorphicLayoutEffect(() => {
    if (seen.current === shape) return;
    seen.current = shape;
    if (lifted === undefined) return;
    if (map.has(lifted)) follow(lifted);
    else cancel();
  });
  useEffect(() => () => clearTimeout(waiting.current?.timer), []);

  // ---- Keys.

  const onKeyDown = (event: KeyboardEvent<HTMLElement>, id: string) => {
    const arrow = /^Arrow(Up|Down|Left|Right)$/.exec(event.key)?.[1];
    if (!arrow || !event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    // Also where there is nowhere to go: with Left the browser would leave the page.
    event.preventDefault();
    (event as { preventBaseUIHandler?: () => void }).preventBaseUIHandler?.();
    if (dragged) return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    choose(
      id,
      arrow === "Up"
        ? "up"
        : arrow === "Down"
          ? "down"
          : (arrow === "Right") === rtl
            ? "out"
            : "in",
    );
  };

  // ---- What the rows show, and what they call.

  const open = expanded === true ? undefined : new Set(expanded);
  const viewsOf = (list: readonly SortableTreeNode[]): View[] =>
    list.flatMap((node) => {
      const row = map.get(node.id);
      // Of two nodes with one id only the first is in the tree.
      if (row?.node !== node) return [];
      const { id, level, position, parent, hasChildren } = row;
      const isOpen = hasChildren && (!open || open.has(id));
      return {
        ...{ node, level, position, parent, hasChildren, isOpen, isIdle: idle.has(id) },
        drag:
          dragged?.id === id ? { height: dragged.height, isRefused: !dragged.place } : undefined,
        below: isOpen ? viewsOf(node.children ?? []) : [],
      };
    });

  const onPress = useStableCallback(press);
  const onKey = useStableCallback(onKeyDown);
  const onChoose = useStableCallback(choose);
  const onToggle = useStableCallback((id: string, isOpen: boolean) => {
    measure();
    setOpen(id, isOpen);
  });
  const movesOf = useStableCallback((id: string) =>
    choices(id).map((choice) => ({ ...choice, words: wordsFor(choice) })),
  );
  const calls = useMemo(
    () => ({ onPress, onKey, onChoose, onToggle, movesOf }),
    [onPress, onKey, onChoose, onToggle, movesOf],
  );
  return { views: viewsOf(nodes), labels, elements, dragged, region, calls };
}

type Tree = ReturnType<typeof useTree>;

/** Keeps the element of a row, by the id of its node. */
function useElement(elements: Map<string, HTMLElement>, id: string) {
  const own = useRef<HTMLDivElement>(null);
  useIsomorphicLayoutEffect(() => {
    const element = own.current;
    if (!element) return;
    elements.set(id, element);
    return () => {
      // In another branch it is another element, which may be there already.
      if (elements.get(id) === element) elements.delete(id);
    };
  }, [elements, id]);
  return own;
}

function Handle({ view: { node, isIdle }, look }: { view: View; look: Look }) {
  const { labels, getItemLabel, calls, size, grab, disabled } = look;
  const { id } = node;
  // Worked out as the menu opens: for all handles at each step of a drag, they would hold it up.
  const [moves, setMoves] = useState<ReturnType<typeof calls.movesOf>>([]);
  return (
    <Menu
      onOpenChange={(open, details) => {
        if (open && isIdle) details.cancel();
        else if (open) setMoves(calls.movesOf(id));
      }}
    >
      <MenuTrigger
        aria-label={labels.handle(getItemLabel(node))}
        onPointerDown={(event) => {
          if (!isIdle) calls.onPress(event, id, true);
          // A menu that opens as soon as the button goes down would be open before anybody drags.
          // Without these two events it opens with the click, which a drag swallows.
          event.preventBaseUIHandler();
        }}
        onMouseDown={(event) => event.preventBaseUIHandler()}
        onKeyDown={(event) => calls.onKey(event, id)}
        disabled={disabled}
        // One that has nowhere to go keeps the focus all the same: it may have just come.
        {...(isIdle && { "aria-disabled": true })}
        data-slot="sortable-tree-handle"
        className={cn(
          handleClasses.base,
          handleClasses.size[size],
          grab === "item" && handleClasses.quiet,
        )}
      >
        <GripVerticalIcon aria-hidden="true" />
      </MenuTrigger>
      <MenuContent align="start">
        {moves.map(({ key, of, words }) => (
          <MenuItem key={`${key} ${of}`} onClick={() => calls.onChoose(id, key, of)}>
            {words}
          </MenuItem>
        ))}
      </MenuContent>
    </Menu>
  );
}

/** What all rows know. It stays the same while a row is dragged. */
interface Look extends Pick<Tree, "labels" | "elements" | "calls"> {
  draw: (node: SortableTreeNode, state: SortableTreeState) => ReactNode;
  getItemLabel: (node: SortableTreeNode) => string;
  variant: "lines" | "separated";
  size: Size;
  grab: "handle" | "item";
  indent: number;
  collapsible: boolean;
  disabled: boolean;
}

const isSameRow = (a: { view: View; look: Look }, b: { view: View; look: Look }) =>
  a.look === b.look && isSameView(a.view, b.view);

const Item = memo(function Item({ view, look }: { view: View; look: Look }) {
  const { labels, getItemLabel, calls, draw, variant, size, grab, indent } = look;
  const { collapsible, disabled } = look;
  const { node, level, position, parent, hasChildren, isOpen, drag } = view;
  const { id } = node;
  const element = useElement(look.elements, id);
  const isDragged = drag !== undefined;
  const below = isDragged ? countBelow(node) : 0;
  const isHeld = grab === "item" && !disabled;
  const isJoined = variant === "lines";
  const { handle: atHandle, text: atText } = starts[size];
  const handle = <Handle view={view} look={look} />;
  return (
    <li
      data-slot="sortable-tree-item"
      style={drag && { height: drag.height }}
      className={cn(
        "relative min-w-0",
        !isJoined && [
          "group/sortable-tree-item",
          // The line that joins it to its parent, and the one that goes on to the next.
          level > 1 &&
            "before:pointer-events-none before:absolute before:end-full before:-top-(--glowyx-sortable-tree-gap) before:h-[calc(var(--glowyx-sortable-tree-gap)+var(--glowyx-sortable-tree-middle))] before:w-(--glowyx-sortable-tree-guide) before:rounded-es-md before:border-border before:border-s before:border-b",
          level > 1 &&
            "not-last:after:pointer-events-none not-last:after:absolute not-last:after:-start-(--glowyx-sortable-tree-guide) not-last:after:inset-y-0 not-last:after:border-border not-last:after:border-s",
        ],
        isDragged &&
          "rounded-(--glowyx-sortable-tree-radius,--theme(--radius-md)) bg-muted forced-colors:outline-1 forced-colors:outline-dashed",
      )}
    >
      <div
        ref={element}
        data-slot="sortable-tree-row"
        data-motion-key={id}
        data-level={level}
        data-dragging={isDragged ? "" : undefined}
        data-refused={drag?.isRefused ? "" : undefined}
        onPointerDown={isHeld ? (event) => calls.onPress(event, id, false) : undefined}
        style={{
          paddingInlineStart: `calc(${grab === "handle" || collapsible ? atHandle : atText} + ${isJoined && !isDragged ? (level - 1) * indent : 0}px)`,
          ...(isHeld && { WebkitTouchCallout: "none" }),
        }}
        className={cn(
          rowClasses.base,
          rowClasses.size[size],
          rowClasses.variant[variant],
          isJoined && (level > 1 || position > 1) && "border-border border-t",
          isHeld &&
            "cursor-(--glowyx-cursor-drag,grab) select-none data-dragging:cursor-grabbing data-refused:cursor-(--glowyx-cursor-disabled,not-allowed)",
          isDragged && [rowClasses.dragging, "border-transparent"],
        )}
      >
        {grab === "handle" && handle}
        {collapsible &&
          (hasChildren ? (
            <button
              type="button"
              data-slot="sortable-tree-arrow"
              aria-expanded={isOpen && !isDragged}
              aria-label={labels.children(getItemLabel(node))}
              onClick={() => calls.onToggle(id, !isOpen)}
              className={cn(buttonClasses, "size-6 cursor-(--glowyx-cursor-action,pointer)")}
            >
              <ChevronRightIcon
                aria-hidden="true"
                data-slot="sortable-tree-chevron"
                className={cn(
                  "transition-transform duration-150 motion-reduce:transition-none",
                  isOpen && !isDragged ? "rotate-90" : "rtl:rotate-180",
                )}
              />
            </button>
          ) : (
            <span data-slot="sortable-tree-room" className="w-6 shrink-0" />
          ))}
        <div data-slot="sortable-tree-content" className="flex min-w-0 flex-1 items-center gap-2">
          {draw(node, { level, position, parent, hasChildren, open: isOpen, dragging: isDragged })}
        </div>
        {below > 0 && (
          <span
            aria-hidden="true"
            data-slot="sortable-tree-count"
            className="absolute -end-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 font-medium text-primary-foreground text-xs tabular-nums forced-colors:border"
          >
            {below}
          </span>
        )}
        {grab === "item" && handle}
      </div>
      {isOpen && (
        // Hidden while it is dragged and not gone, so that what is in its rows is still there after.
        <List
          views={view.below}
          label={labels.children(getItemLabel(node))}
          isInside
          hidden={isDragged}
          look={look}
        />
      )}
    </li>
  );
}, isSameRow);

function List({
  views,
  label,
  isInside = false,
  hidden,
  look,
}: {
  views: readonly View[];
  label: string;
  isInside?: boolean | undefined;
  hidden?: boolean | undefined;
  look: Look;
}) {
  const { variant, size, indent } = look;
  const isJoined = variant === "lines";
  return (
    <ul
      data-slot="sortable-tree-list"
      // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without marks for no list.
      role="list"
      aria-label={label}
      hidden={hidden}
      style={isInside && !isJoined ? { marginInlineStart: indent } : undefined}
      className={cn(
        "relative m-0 min-w-0 list-none p-0",
        !hidden && "flex flex-col",
        !isJoined && [gaps[size], isInside && nestedGaps[size]],
      )}
    >
      {views.map((view) => (
        <Item key={view.node.id} view={view} look={look} />
      ))}
    </ul>
  );
}

const Root = forwardRef<HTMLDivElement, SortableTreeProps>(function SortableTree(
  {
    value,
    defaultValue,
    onValueChange,
    onMove,
    label,
    getItemLabel = nameOf,
    children: draw = getItemLabel,
    maxDepth,
    canMove,
    collapsible = false,
    expanded,
    defaultExpanded,
    onExpandedChange,
    handle = "handle",
    variant = "lines",
    size = "md",
    indent = 24,
    disabled = false,
    empty,
    labels,
    style,
    ...props
  },
  forwardedRef,
) {
  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs<HTMLElement>(forwardedRef as ForwardedRef<HTMLElement>, root);
  const tree = useTree(
    {
      ...{ value, defaultValue, onValueChange, onMove, label, getItemLabel, maxDepth, canMove },
      ...{ collapsible, expanded, defaultExpanded, onExpandedChange, indent, disabled, labels },
    },
    root,
  );
  const { views, dragged, region, elements, calls, labels: words } = tree;
  const look = useMemo<Look>(
    () => ({
      ...{ labels: words, elements, calls, draw, getItemLabel, variant, size, grab: handle },
      ...{ indent, collapsible, disabled },
    }),
    [
      words,
      elements,
      calls,
      draw,
      getItemLabel,
      variant,
      size,
      handle,
      indent,
      collapsible,
      disabled,
    ],
  );
  return usePart(
    "div",
    "sortable-tree",
    cn(
      "relative w-full min-w-0",
      variant === "lines" &&
        views.length > 0 &&
        "rounded-md border-(length:--glowyx-line,1px) border-border bg-card",
    ),
    {
      ...props,
      style: {
        ...(variant === "separated" && {
          "--glowyx-sortable-tree-guide": `${indent / 2}px`,
          "--glowyx-sortable-tree-middle": joints[size].middle,
          "--glowyx-sortable-tree-gap": joints[size].gap,
        }),
        ...style,
      } as CSSProperties,
      children: (
        <>
          <List views={views} label={label} look={look} />
          {views.length === 0 && empty !== undefined && (
            <div
              data-slot="sortable-tree-empty"
              className="flex min-h-14 items-center justify-center rounded-md border border-input border-dashed px-3 py-2 text-center text-muted-foreground text-sm wrap-anywhere"
            >
              {empty}
            </div>
          )}
          {dragged?.place && (
            <span
              aria-hidden="true"
              data-slot="sortable-tree-line"
              data-level={dragged.place.level}
              style={{
                top: dragged.top,
                insetInlineStart: `calc(${starts[size].handle} + ${(dragged.place.level - 1) * indent}px)`,
              }}
              className="pointer-events-none absolute end-0 z-1 -mt-px h-0.5 rounded-full bg-primary before:absolute before:start-0 before:top-1/2 before:size-2.5 before:-translate-y-1/2 before:rounded-full before:border-2 before:border-primary before:bg-background forced-colors:bg-[Highlight] forced-colors:before:border-[Highlight]"
            />
          )}
          {region}
        </>
      ),
    },
    ref as unknown as ForwardedRef<HTMLElement>,
    {
      "data-variant": variant,
      "data-size": size,
      "data-disabled": disabled ? "" : undefined,
    },
  );
});

/**
 * A tree that people arrange: by dragging, up and down for the place and sideways for the level, from the
 * menu of each handle, or with Alt and an arrow key. It is a nested list, so its rows may hold fields and
 * buttons.
 */
export const SortableTree = Root as unknown as <Node extends SortableTreeNode = SortableTreeNode>(
  props: SortableTreeProps<Node> & RefAttributes<HTMLDivElement>,
) => ReactElement;
