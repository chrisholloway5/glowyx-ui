"use client";

import { cn } from "cn";
import { CheckIcon, ChevronRightIcon, EllipsisIcon, MinusIcon } from "lucide-react";
import {
  type CSSProperties,
  createContext,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type ReactElement,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type Ref,
  type RefAttributes,
  useContext,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import {
  type UseTreeOptions,
  type UseTreeReturn,
  type UseTreeRow,
  useTree,
} from "../../hooks/use-tree.js";
import { useVirtualRows } from "../../hooks/use-virtual-rows.js";
import { flattenTree, type TreeNode } from "../../lib/tree-data.js";
import { searchTreeView } from "../../lib/tree-view-search.js";
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from "./context-menu.js";
import { SearchHighlight } from "./search-highlight.js";
import { Skeleton } from "./skeleton.js";
import { Spinner } from "./spinner.js";

/** All words that a Tree View writes. */
export interface TreeViewLabels {
  /** In a tree without nodes. Default `"Nothing here"`. */
  empty: string;
  /** Where a search finds nothing. Default `"Nothing found"`. */
  noMatches: string;
  /** What a screen reader says after a search. Default `"3 found"`. */
  matches: (count: number) => string;
  /** In a row whose children didn't come. Default `"Couldn't be loaded"`. */
  failed: string;
  /** Beside it. Default `"Try again"`. */
  retry: string;
  /** For screen readers, on a closed row with a chosen one in it. Default `"holds what is chosen"`. */
  holds: string;
}

/** What `actionsRef` holds. */
export type TreeViewActions = Pick<
  UseTreeReturn,
  "toggle" | "expandAll" | "collapseAll" | "reveal"
>;

export interface TreeViewOwnProps<Node = TreeNode> extends UseTreeOptions<Node> {
  /** What the tree holds, for screen readers: `"Categories"`. */
  label: string;
  /** A picture before each name, such as an open or a closed folder. */
  icon?: ((node: Node, state: { isOpen: boolean }) => ReactNode) | undefined;
  /** Shows a line for each level. Those of the branch that has the focus light up. Default `false`. */
  guides?: boolean | undefined;
  /** How high a row is: 28, 32 or 40 px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /**
   * Leaves only the names in which this stands, with what they are in and what is in them. What was
   * open before comes back when it is empty again.
   */
  search?: string | undefined;
  /** The items of a menu for a node, as `MenuItem`s. Nothing for a node without a menu. */
  itemMenu?: ((node: Node) => ReactNode) | undefined;
  /**
   * What opens a node: the `"arrow"` alone, or a press anywhere on the `"row"`, for a tree in which
   * people only find their way. Where there are boxes to tick it is always the arrow. Default `"arrow"`.
   */
  openOn?: "arrow" | "row" | undefined;
  /**
   * Draws only the rows near the view, in a tree that scrolls because it has a height. `"auto"` does so
   * from 200 open rows. Default `"auto"`.
   */
  virtual?: "auto" | boolean | undefined;
  /** Draws a row your own way. It has to be a `TreeItem`. */
  renderItem?: ((row: UseTreeRow<Node>) => ReactNode) | undefined;
  /** Shown while there are no nodes. Default: a line of text. */
  empty?: ReactNode | undefined;
  /** Opens, closes and shows nodes from outside. */
  actionsRef?: Ref<TreeViewActions> | undefined;
  /** The words, for another language. */
  labels?: Partial<TreeViewLabels> | undefined;
}

export type TreeViewProps<Node = TreeNode> = TreeViewOwnProps<Node> &
  Omit<PartProps<"div">, keyof TreeViewOwnProps | "children">;

const defaultLabels: TreeViewLabels = {
  empty: "Nothing here",
  noMatches: "Nothing found",
  matches: (count) => `${count.toLocaleString("en-US")} found`,
  failed: "Couldn't be loaded",
  retry: "Try again",
  holds: "holds what is chosen",
};

/** From so many open rows on, only those near the view are drawn. */
const MANY = 200;
/** After so many levels a row stands in no further, or nothing would be left for its name. */
const DEEPEST = 8;

const sizeClasses = {
  sm: "min-h-7 py-1 text-[0.8125rem] leading-5",
  md: "min-h-8 py-1.5 text-sm leading-5",
  lg: "min-h-10 py-2 text-base leading-6",
};
const heights = { sm: 28, md: 32, lg: 40 };

/** Where the lines and the arrow of a level are, from the start of the row. */
const indentOf = (level: number) =>
  `min(${Math.min(level - 1, DEEPEST)} * var(--glowyx-tree-view-step,1.25rem), 40%)`;

interface TreeItemContextValue {
  row: UseTreeRow<unknown>;
  rowProps: Record<string, unknown>;
  toggleProps: ReturnType<UseTreeReturn["toggleProps"]>;
  /** Fetches the children again that didn't come. */
  retry: () => void;
  ticks: boolean;
  icon: ReactNode;
  size: "sm" | "md" | "lg";
  guides: boolean;
  /** The level of the branch in focus that this row is in. */
  lit: number | undefined;
  /** What is searched for. */
  query: string;
  /** Whether what is chosen is in this closed row. */
  holds: boolean;
  /** `undefined` without a menu. */
  openMenu: ((from: HTMLElement) => void) | undefined;
  isMenuOpen: boolean;
  words: TreeViewLabels;
  measure: (element: Element | null) => void;
  gap: number;
}

const TreeItemContext = createContext<TreeItemContextValue | null>(null);

function useItem(part: string): TreeItemContextValue {
  const item = useContext(TreeItemContext);
  if (!item) throw new Error(`Glowyx UI: ${part} must be inside a TreeView, in its renderItem.`);
  return item;
}

/** Whether a press is for the row, and not for something in it. */
function isPlain({ target, currentTarget, ...event }: ReactMouseEvent<HTMLElement>): boolean {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey) return false;
  const control = (target as Element).closest("a,button,input,select,textarea,label,summary");
  return !control || control === currentTarget || !currentTarget.contains(control);
}

/** The row that something is in. */
const rowAt = (target: EventTarget) =>
  (target as Element).closest<HTMLElement>("[data-tree-row]") ?? undefined;

const Root = forwardRef<HTMLDivElement, TreeViewProps>(function TreeView(
  {
    label,
    nodes,
    getId,
    getChildren,
    hasChildren,
    getLabel,
    expanded: expandedProp,
    defaultExpanded = [],
    onExpandedChange,
    selected: selectedProp,
    defaultSelected = [],
    onSelectedChange,
    selectionMode = "none",
    isDisabled,
    loadChildren,
    onAction,
    icon,
    guides = false,
    size = "md",
    search = "",
    itemMenu,
    openOn = "arrow",
    virtual = "auto",
    renderItem,
    empty,
    actionsRef,
    labels,
    ...props
  },
  ref,
) {
  const words = { ...defaultLabels, ...labels };
  const { announce, region } = useAnnounce();
  const scroller = useRef<HTMLDivElement | null>(null);

  // ---- What is open. A search opens what it finds, and leaves what people have opened as it is.

  const [open, setOpen] = useControllableState<readonly string[]>({
    name: "expanded",
    value: expandedProp,
    defaultValue: () =>
      defaultExpanded === true
        ? flattenTree(nodes, { getId, getChildren, hasChildren, expanded: true })
            .filter((row) => row.hasChildren)
            .map((row) => row.id)
        : defaultExpanded,
    onValueChange: (ids) => onExpandedChange?.([...ids]),
  });
  const [selected, setSelected] = useControllableState<readonly string[]>({
    name: "selected",
    value: selectedProp,
    defaultValue: defaultSelected,
    onValueChange: (ids) => onSelectedChange?.([...ids]),
  });

  const query = search.trim();
  const found = useMemo(
    () =>
      query === ""
        ? null
        : searchTreeView(nodes, query, { getId, getChildren, hasChildren, getLabel }),
    [nodes, query, getId, getChildren, hasChildren, getLabel],
  );
  /** What people have opened and closed among what this search has found. */
  const [among, setAmong] = useState<{ query: string; ids: readonly string[] } | null>(null);
  const shownChildren = useMemo(() => {
    if (!found) return getChildren;
    const idOf = getId ?? ((node: TreeNode) => node.id);
    const childrenOf = getChildren ?? ((node: TreeNode) => node.children);
    return (node: TreeNode) => found.children.get(idOf(node)) ?? childrenOf(node);
  }, [found, getId, getChildren]);

  const tree = useTree<TreeNode>({
    nodes: found ? found.nodes : nodes,
    getId,
    getChildren: shownChildren,
    hasChildren,
    getLabel,
    expanded: found ? (among?.query === query ? among.ids : found.expanded) : open,
    onExpandedChange: (ids) => (found ? setAmong({ query, ids }) : setOpen(ids)),
    selected,
    onSelectedChange: setSelected,
    selectionMode,
    isDisabled,
    loadChildren:
      loadChildren &&
      ((node) =>
        Promise.resolve(loadChildren(node)).catch((error: unknown) => {
          const name = getLabel ? getLabel(node) : node.label;
          announce(`${name}: ${words.failed}`);
          throw error;
        })),
    onAction,
  });
  const { rows } = tree;

  const said = useRef(query);
  const count = found?.count ?? 0;
  const result = count > 0 ? words.matches(count) : words.noMatches;
  useEffect(() => {
    if (said.current === query) return;
    said.current = query;
    // Another list, which begins at its top.
    scroller.current?.scrollTo?.({ top: 0 });
    announce(query === "" ? "" : result);
  }, [query, result, announce]);

  // ---- What is drawn: a line for each row, and one below a branch that is loading.

  const lines = rows.flatMap((row) =>
    row.isLoading && row.isOpen
      ? [
          { row, isRow: true },
          { row, isRow: false },
        ]
      : [{ row, isRow: true }],
  );
  const isLong = virtual === "auto" ? lines.length >= MANY : virtual;
  const stop = lines.findIndex(({ row }) => row.isTabStop);
  const { items, before, after, scrollToIndex } = useVirtualRows({
    count: lines.length,
    getKey(index) {
      const line = lines[index];
      return line ? `${line.isRow ? "row" : "loading"} ${line.row.id}` : index;
    },
    estimate: heights[size],
    scroller,
    ...(isLong
      ? { initialCount: 40, overscan: 8 }
      : { initialCount: lines.length, overscan: lines.length }),
    // The one that has the focus stays in the page, or its keys would go with it.
    keep: stop < 0 ? [] : [stop],
  });

  /** A row to scroll to, which may still have to be opened or drawn. */
  const wanted = useRef<string | null>(null);
  const goTo = useStableCallback(() => {
    if (wanted.current === null) return;
    const index = lines.findIndex(({ row }) => row.id === wanted.current);
    if (index < 0) return;
    wanted.current = null;
    scrollToIndex(index, { align: "nearest" });
  });
  useIsomorphicLayoutEffect(goTo);
  const { toggle, expandAll, collapseAll, reveal } = tree;
  useImperativeHandle(
    actionsRef,
    () => ({
      toggle,
      expandAll,
      collapseAll,
      reveal(id, options) {
        wanted.current = id;
        reveal(id, options);
        goTo();
      },
    }),
    [toggle, expandAll, collapseAll, reveal, goTo],
  );

  // ---- Where what is chosen hides, and which lines are lit.

  const chooses = selectionMode === "single" || selectionMode === "multiple";
  const holders = new Set<string>();
  if (chooses && selected.length > 0) {
    const shown = new Set(rows.map((row) => row.id));
    const away = selected.filter((id) => !shown.has(id));
    if (away.length > 0) {
      const all = flattenTree(nodes, { getId, getChildren, hasChildren, expanded: true });
      const parents = new Map(all.map((row) => [row.id, row.parent]));
      for (const id of away) {
        let at = parents.get(id);
        while (at && !shown.has(at)) at = parents.get(at);
        if (at) holders.add(at);
      }
    }
  }

  const focused = lines[stop]?.row;
  const branch = focused?.isOpen ? focused : rows.find((row) => row.id === focused?.parent);
  const litFrom = guides && branch ? lines.findIndex(({ row }) => row === branch) : -1;
  const litTo = lines.findIndex(({ row }, at) => at > litFrom && row.level <= (branch?.level ?? 0));
  const isLit = (index: number) => litFrom >= 0 && index > litFrom && (litTo < 0 || index < litTo);

  // ---- The menu. There is one for all rows, which asks what to show for the row it was opened on.

  const [menuFor, setMenuFor] = useState<{ row: UseTreeRow; at: number } | null>(null);
  const [isMenuOpen, setMenuOpen] = useState(false);
  const openMenu = (from: HTMLElement) => {
    const { left, right, bottom } = from.getBoundingClientRect();
    const isRtl = getComputedStyle(from).direction === "rtl";
    const at = { clientX: isRtl ? right : left, clientY: bottom };
    from.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, ...at }));
  };
  /** The row that an event is on, if it has a menu, which is then for that row. */
  const takeRow = (target: EventTarget): HTMLElement | undefined => {
    const element = rowAt(target);
    const at = rows.findIndex(({ id }) => id === element?.dataset.treeRow);
    const row = rows[at];
    if (!row || row.isDisabled || !itemMenu?.(row.node)) return undefined;
    setMenuFor({ row, at });
    return element;
  };
  const menuRow = rows.find((row) => row.id === menuFor?.row.id);
  /** Where the focus goes from the menu. Its row may have gone by it: then to the one after that. */
  const afterMenu = () => {
    // One of its items may have put it somewhere, such as into a field for the row's new name.
    const now = scroller.current?.ownerDocument.activeElement;
    if (now && now !== now.ownerDocument.body && !now.closest("[role=menu]")) return false;
    const id = (menuRow ?? rows[Math.min(menuFor?.at ?? 0, rows.length - 1)])?.id;
    const drawn = scroller.current?.querySelectorAll<HTMLElement>("[data-tree-row]") ?? [];
    return [...drawn].find((one) => one.dataset.treeRow === id) ?? true;
  };

  // ---- The rows.

  /** Without anything to choose or to do, the tree itself opens a row that is pressed. */
  const joins =
    openOn === "row" && (chooses || (selectionMode === "none" && onAction !== undefined));
  const rowPropsOf = (row: UseTreeRow) => {
    const own = tree.rowProps(row);
    if (!joins || !row.hasChildren) return own;
    return {
      ...own,
      onClick(event: ReactMouseEvent<HTMLElement>) {
        const opens = isPlain(event);
        own.onClick(event);
        if (opens) toggle(row.id);
      },
      // Two presses have opened and closed it by then.
      onDoubleClick: onAction && own.onDoubleClick,
    };
  };

  const treeProps = {
    ...tree.treeProps,
    "aria-label": label,
    onKeyDown(event: KeyboardEvent<HTMLElement>) {
      const row = event.target as HTMLElement;
      // The menu key sends a contextmenu event by itself. For this one a Mac sends none.
      if (itemMenu && event.key === "F10" && event.shiftKey && row.dataset.treeRow) {
        event.preventDefault();
        openMenu(row.querySelector<HTMLElement>("[data-slot=tree-item-label]") ?? row);
      } else tree.treeProps.onKeyDown(event);
    },
  };
  const body = (
    <div
      {...treeProps}
      data-slot="tree-view-tree"
      className="group/tree-view select-none"
      style={{ paddingTop: before, paddingBottom: after }}
    >
      {items.map(({ index, key, gap, measure }) => {
        const { row, isRow } = lines[index] as (typeof lines)[number];
        if (!isRow) {
          return (
            <div
              key={key}
              ref={measure}
              aria-hidden="true"
              data-slot="tree-view-loading"
              className={cn("flex items-center ps-7", sizeClasses[size])}
              style={{ marginInlineStart: indentOf(row.level + 1), marginTop: gap || undefined }}
            >
              <Skeleton className="h-3 w-24 max-w-full" />
            </div>
          );
        }
        const item: TreeItemContextValue = {
          row,
          rowProps: rowPropsOf(row),
          toggleProps: tree.toggleProps(row),
          retry: () => toggle(row.id),
          ticks: selectionMode === "checkbox",
          icon: icon?.(row.node, { isOpen: row.isOpen }),
          size,
          guides,
          lit: isLit(index) && branch && branch.level <= DEEPEST ? branch.level : undefined,
          query,
          holds: holders.has(row.id),
          openMenu: !row.isDisabled && itemMenu?.(row.node) ? openMenu : undefined,
          isMenuOpen: isMenuOpen && menuRow === row,
          words,
          measure,
          gap,
        };
        return (
          <TreeItemContext.Provider key={key} value={item}>
            {renderItem ? renderItem(row) : <TreeItem />}
          </TreeItemContext.Provider>
        );
      })}
    </div>
  );

  const nothing =
    found && nodes.length > 0 ? (
      <p data-slot="tree-view-empty" className="m-0 px-2 py-1.5 text-muted-foreground text-sm">
        {words.noMatches}
      </p>
    ) : (
      (empty ?? (
        <p data-slot="tree-view-empty" className="m-0 px-2 py-1.5 text-muted-foreground text-sm">
          {words.empty}
        </p>
      ))
    );

  return usePart(
    "div",
    "tree-view",
    "relative min-w-0 overflow-auto p-1 text-foreground",
    {
      ...props,
      children: (
        <>
          {rows.length === 0 ? (
            nothing
          ) : itemMenu ? (
            <ContextMenu onOpenChange={setMenuOpen}>
              <ContextMenuTrigger
                onContextMenu={(event) => {
                  const row = takeRow(event.target);
                  // Where the focus goes back to afterwards.
                  if (row) return row.focus({ preventScroll: true });
                  // Beside the rows, and on one without a menu, the browser's own is the better one. A
                  // listener on the document would keep that away too.
                  event.preventBaseUIHandler();
                  event.nativeEvent.stopImmediatePropagation();
                }}
                onTouchStart={(event) => {
                  // A finger that stays opens the menu without the event above.
                  if (!takeRow(event.target)) event.preventBaseUIHandler();
                }}
              >
                {body}
              </ContextMenuTrigger>
              <ContextMenuContent finalFocus={afterMenu}>
                {menuFor && itemMenu((menuRow ?? menuFor.row).node)}
              </ContextMenuContent>
            </ContextMenu>
          ) : (
            body
          )}
          {region}
        </>
      ),
    },
    useMergedRefs<HTMLElement>(ref as Ref<HTMLElement>, scroller as Ref<HTMLElement>) as never,
    { "data-size": size },
  );
});

/**
 * Things inside things, such as folders, categories or places: people open and close them with a pointer
 * or the arrow keys, choose or tick them, and find them by name.
 */
export const TreeView = Root as unknown as {
  <Node extends TreeNode>(
    props: TreeViewProps<Node> & RefAttributes<HTMLDivElement>,
  ): ReactElement | null;
  <Node>(
    props: TreeViewProps<Node> &
      Required<Pick<UseTreeOptions<Node>, "getId" | "getChildren" | "getLabel">> &
      RefAttributes<HTMLDivElement>,
  ): ReactElement | null;
};

export type TreeItemProps = PartProps<"div">;

/** One row, for a `renderItem` of your own. Without children it draws its usual parts. */
export const TreeItem = forwardRef<HTMLElement, TreeItemProps>(function TreeItem(
  { children, ...props },
  ref,
) {
  const { row, rowProps, icon, size, guides, lit, holds, isMenuOpen, measure, gap } =
    useItem("TreeItem");
  return usePart(
    "div",
    "tree-item",
    cn(
      "group/tree-item relative box-border flex min-w-0 cursor-(--glowyx-cursor-action,pointer) items-start gap-1.5 rounded-(--glowyx-radius-field,--theme(--radius-md)) pe-2 text-inherit no-underline [padding-inline-start:var(--glowyx-tree-view-indent)] pointer-coarse:min-h-11 pointer-coarse:py-3",
      "hover:bg-foreground/4 focus-visible:z-1 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset",
      "data-menu-open:bg-foreground/6 data-selected:bg-primary/12 data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:text-muted-foreground",
      "forced-colors:data-selected:outline-2 forced-colors:data-selected:outline-[Highlight] forced-colors:data-selected:-outline-offset-2 forced-colors:data-disabled:text-[GrayText]",
      guides &&
        "before:pointer-events-none before:absolute before:inset-y-0 before:start-0 before:w-(--glowyx-tree-view-indent) before:bg-[repeating-linear-gradient(to_right,transparent_0_calc(var(--glowyx-tree-view-step,1.25rem)/2-1px),--theme(--color-border)_calc(var(--glowyx-tree-view-step,1.25rem)/2-1px)_calc(var(--glowyx-tree-view-step,1.25rem)/2),transparent_calc(var(--glowyx-tree-view-step,1.25rem)/2)_var(--glowyx-tree-view-step,1.25rem))] rtl:before:-scale-x-100",
      lit !== undefined &&
        "after:pointer-events-none after:absolute after:inset-y-0 after:start-(--glowyx-tree-view-lit) after:w-px after:bg-primary after:opacity-0 group-focus-within/tree-view:after:opacity-100 forced-colors:after:bg-[Highlight]",
      sizeClasses[size],
    ),
    {
      ...props,
      children: children ?? (
        <>
          <TreeItemToggle />
          <TreeItemCheck />
          {icon != null && typeof icon !== "boolean" && <TreeItemIcon>{icon}</TreeItemIcon>}
          <TreeItemLabel />
          <TreeItemMenu />
        </>
      ),
    },
    useMergedRefs<HTMLElement>(ref, measure) as unknown as ForwardedRef<HTMLElement>,
    {
      ...rowProps,
      "data-holds": holds ? "" : undefined,
      "data-menu-open": isMenuOpen ? "" : undefined,
      "data-failed": row.error === undefined ? undefined : "",
      style: {
        "--glowyx-tree-view-indent": indentOf(row.level),
        ...(lit !== undefined && {
          "--glowyx-tree-view-lit": `calc(${indentOf(lit)} + var(--glowyx-tree-view-step,1.25rem) / 2 - 1px)`,
        }),
        marginTop: gap || undefined,
      } as CSSProperties,
    },
  );
});

export type TreeItemToggleProps = Omit<PartProps<"span">, "children">;

/** The arrow that opens a row, or its empty place. While the children are on their way, a spinner. */
export const TreeItemToggle = forwardRef<HTMLElement, TreeItemToggleProps>(
  function TreeItemToggle(props, ref) {
    const { row, toggleProps } = useItem("TreeItemToggle");
    return usePart(
      "span",
      "tree-item-toggle",
      // As wide as a level and a little more. A press above and below it counts too.
      "relative -mx-0.5 flex h-[1lh] w-[calc(var(--glowyx-tree-view-step,1.25rem)+0.25rem)] shrink-0 items-center justify-center text-muted-foreground before:absolute before:inset-x-0 before:-inset-y-2",
      {
        ...props,
        children: row.isLoading ? (
          <Spinner decorative />
        ) : (
          row.hasChildren && (
            <ChevronRightIcon
              data-slot="tree-item-arrow"
              className="size-4 transition-transform duration-150 rtl:-scale-x-100 group-data-open/tree-item:rotate-90 rtl:group-data-open/tree-item:-rotate-90 motion-reduce:transition-none"
            />
          )
        ),
      },
      ref,
      toggleProps,
    );
  },
);

export type TreeItemCheckProps = Omit<PartProps<"span">, "children">;

/** The box to tick, where the tree has any. */
export const TreeItemCheck = forwardRef<HTMLElement, TreeItemCheckProps>(
  function TreeItemCheck(props, ref) {
    const { row, ticks } = useItem("TreeItemCheck");
    const box = usePart(
      "span",
      "tree-item-check",
      "flex h-[1lh] shrink-0 items-center",
      {
        ...props,
        children: (
          // A picture. The row itself is what a screen reader takes for a checkbox.
          <span
            data-slot="tree-item-box"
            className={cn(
              "flex size-(--glowyx-checkbox-size,--spacing(4)) items-center justify-center rounded-(--glowyx-checkbox-radius,var(--glowyx-radius-mark,min(calc(var(--radius)/3),0.375rem))) border-(length:--glowyx-checkbox-line,var(--glowyx-line,1px)) border-input bg-background text-primary-foreground [&>svg]:size-(--glowyx-checkbox-mark,--spacing(3.5))",
              "group-data-disabled/tree-item:opacity-50 forced-colors:group-data-disabled/tree-item:border-[GrayText] forced-colors:group-data-disabled/tree-item:opacity-100",
              row.checked &&
                "border-primary bg-primary [print-color-adjust:exact] forced-colors:border-[CanvasText] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]",
            )}
          >
            {row.checked === "mixed" ? <MinusIcon /> : row.checked && <CheckIcon />}
          </span>
        ),
      },
      ref,
      { "aria-hidden": true },
    );
    return ticks ? box : null;
  },
);

export type TreeItemIconProps = PartProps<"span">;

/** The place of a picture before the name. Screen readers pass over it. */
export const TreeItemIcon = forwardRef<HTMLElement, TreeItemIconProps>(
  function TreeItemIcon(props, ref) {
    return usePart(
      "span",
      "tree-item-icon",
      "flex h-[1lh] shrink-0 items-center text-muted-foreground [&_svg:not([class*='size-'])]:size-4",
      props,
      ref,
      { "aria-hidden": true },
    );
  },
);

export type TreeItemLabelProps = PartProps<"span">;

/**
 * The name, with what is searched for marked in it. Below it stands that the children didn't come, if
 * they didn't. Without children it is the name that `getLabel` gives.
 */
export const TreeItemLabel = forwardRef<HTMLElement, TreeItemLabelProps>(function TreeItemLabel(
  { children, ...props },
  ref,
) {
  const { row, query, holds, retry, words } = useItem("TreeItemLabel");
  const text = children ?? row.label;
  return usePart(
    "span",
    "tree-item-label",
    "wrap-anywhere min-w-0 flex-1",
    {
      ...props,
      children: (
        <>
          <bdi>
            {query && typeof text === "string" ? (
              <SearchHighlight query={[query]}>{text}</SearchHighlight>
            ) : (
              text
            )}
          </bdi>
          {holds && (
            <>
              <span
                aria-hidden="true"
                data-slot="tree-item-holds"
                className="ms-2 inline-block size-1.5 rounded-full bg-primary/70 align-middle forced-colors:bg-[Highlight]"
              />
              <span className="sr-only">, {words.holds}</span>
            </>
          )}
          {row.error !== undefined && " "}
          {row.error !== undefined && (
            <span data-slot="tree-item-error" className="block text-[0.8125em] text-destructive">
              {words.failed}{" "}
              {/* For a pointer. The arrow keys open the row, which tries again too. */}
              {/* biome-ignore lint/a11y/useKeyWithClickEvents: see above */}
              {/* biome-ignore lint/a11y/noStaticElementInteractions: see above */}
              <span
                data-slot="tree-item-retry"
                className="whitespace-nowrap font-medium text-foreground underline underline-offset-2"
                onClick={(event) => {
                  event.preventDefault();
                  retry();
                }}
              >
                {words.retry}
              </span>
            </span>
          )}
        </>
      ),
    },
    ref,
  );
});

export type TreeItemMenuProps = PartProps<"span">;

/**
 * Three dots that open the row's menu, where it has one. They are for the mouse and for fingers: nothing
 * in the row of a tree can be reached by a screen reader, which has the menu key for it.
 */
export const TreeItemMenu = forwardRef<HTMLElement, TreeItemMenuProps>(function TreeItemMenu(
  { children, ...props },
  ref,
) {
  const { openMenu } = useItem("TreeItemMenu");
  const dots = usePart(
    "span",
    "tree-item-menu",
    "relative -my-0.5 -me-1 ms-auto flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity duration-150 before:absolute before:-inset-y-1.5 before:inset-x-0 hover:bg-foreground/8 hover:text-foreground group-hover/tree-item:opacity-100 group-focus-visible/tree-item:opacity-100 group-data-menu-open/tree-item:opacity-100 motion-reduce:transition-none pointer-coarse:opacity-100 [&_svg]:size-4",
    { ...props, children: children ?? <EllipsisIcon /> },
    ref,
    {
      "aria-hidden": true,
      onClick(event: ReactMouseEvent<HTMLElement>) {
        // Not a press on the row.
        event.preventDefault();
        openMenu?.(event.currentTarget);
      },
      onDoubleClick: (event: ReactMouseEvent<HTMLElement>) => event.preventDefault(),
    },
  );
  return openMenu ? dots : null;
});
