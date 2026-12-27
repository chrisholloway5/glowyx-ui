"use client";

import {
  type FocusEvent as ReactFocusEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefCallback,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { letterOf } from "../lib/key-letter.js";
import { flattenTree, type TreeNode, type TreeRow } from "../lib/tree-data.js";
import { useControllableState } from "./use-controllable-state.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";
import { useStableCallback } from "./use-stable-callback.js";

export type TreeSelectionMode = "none" | "single" | "multiple" | "checkbox";

export interface UseTreeOptions<Node = TreeNode> {
  /** The nodes at the top. A `TreeNode` needs none of the functions below. */
  nodes: readonly Node[];
  /** No two nodes may have the same id. Default: `node.id`. */
  getId?: ((node: Node) => string) | undefined;
  /** Default: `node.children`. */
  getChildren?: ((node: Node) => readonly Node[] | undefined) | undefined;
  /** Says that there are children although none are here yet. Default: `node.hasChildren`. */
  hasChildren?: ((node: Node) => boolean | undefined) | undefined;
  /** What people call a node. Typed letters look for it. Default: `node.label`. */
  getLabel?: ((node: Node) => string) | undefined;
  /** The ids of the open nodes. */
  expanded?: readonly string[] | undefined;
  /** The ids of those that are open at first, or `true` for all. Default: none. */
  defaultExpanded?: readonly string[] | true | undefined;
  onExpandedChange?: ((expanded: string[]) => void) | undefined;
  /** The ids of the chosen nodes, also for a single one. In checkbox mode, of the ticked leaves. */
  selected?: readonly string[] | undefined;
  /** Default: none. */
  defaultSelected?: readonly string[] | undefined;
  onSelectedChange?: ((selected: string[]) => void) | undefined;
  /**
   * `single` and `multiple` choose rows, each on its own. With `checkbox` a tick on a parent ticks
   * what is below it. Default `"none"`.
   */
  selectionMode?: TreeSelectionMode | undefined;
  /**
   * Whether a node can't be chosen, ticked or acted on. It can still be opened, and says nothing about
   * the nodes below it. Default: `node.disabled`.
   */
  isDisabled?: ((node: Node) => boolean | undefined) | undefined;
  /**
   * Fetches the children of a node that has none here yet, when it is first open. Put them into
   * `nodes`, then resolve. When it rejects, the node closes, and opening it tries again.
   */
  loadChildren?: ((node: Node) => Promise<unknown>) | undefined;
  /**
   * What Enter does, and a press, or a double press where one press chooses. In checkbox mode, Enter
   * alone. Without it, Enter does what a press does.
   */
  onAction?: ((node: Node) => void) | undefined;
}

/** A row of the tree as it is shown now. */
export interface UseTreeRow<Node = TreeNode> extends TreeRow<Node> {
  label: string;
  /** Whether it is chosen or ticked. `"mixed"` is a parent with only some ticked below it. */
  checked: boolean | "mixed";
  isDisabled: boolean;
  /** Whether its children are on their way. */
  isLoading: boolean;
  /** What `loadChildren` threw the last time, until it is tried again. Else `undefined`. */
  error: unknown;
  /** Whether Tab stops here: at one row of the tree. A virtual list has to keep it in the page. */
  isTabStop: boolean;
}

/** For the element of a row. */
export interface TreeRowProps {
  role: "treeitem";
  tabIndex: 0 | -1;
  "data-tree-row": string;
  "aria-level": number;
  "aria-posinset": number;
  "aria-setsize": number;
  "aria-expanded": boolean | undefined;
  "aria-selected": boolean | undefined;
  "aria-checked": boolean | "mixed" | undefined;
  "aria-disabled": true | undefined;
  "aria-busy": true | undefined;
  "data-open": "" | undefined;
  "data-selected": "" | undefined;
  "data-checked": "" | undefined;
  "data-indeterminate": "" | undefined;
  "data-disabled": "" | undefined;
  onClick: (event: ReactMouseEvent<HTMLElement>) => void;
  onDoubleClick: (event: ReactMouseEvent<HTMLElement>) => void;
}

export interface UseTreeReturn<Node = TreeNode> {
  /** What is open, top to bottom. Draw one element for each, side by side. */
  rows: UseTreeRow<Node>[];
  /** For the element around the rows. Give it a name too, with `aria-label` or `aria-labelledby`. */
  treeProps: {
    ref: RefCallback<HTMLElement>;
    role: "tree";
    "aria-multiselectable": true | undefined;
    onKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => void;
    onFocus: (event: ReactFocusEvent<HTMLElement>) => void;
    onBlur: (event: ReactFocusEvent<HTMLElement>) => void;
    onPointerDown: (event: ReactPointerEvent<HTMLElement>) => void;
  };
  rowProps: (row: UseTreeRow<Node>) => TreeRowProps;
  /**
   * For the arrow in a row: a press on it opens and closes, and doesn't choose the row. In a row
   * without children it does nothing, so that an empty place of the same width can have it too.
   */
  toggleProps: (row: UseTreeRow<Node>) => {
    "aria-hidden": true;
    onClick: (event: ReactMouseEvent<HTMLElement>) => void;
    onDoubleClick: (event: ReactMouseEvent<HTMLElement>) => void;
  };
  /** Opens a node, or closes it. */
  toggle: (id: string) => void;
  /** Opens all nodes that are here. Those that still have to load do so. */
  expandAll: () => void;
  collapseAll: () => void;
  /**
   * Opens all that is above a node and scrolls to it. `focus` also puts the focus there, which a
   * virtual list needs: without it, a row that isn't drawn yet can't be scrolled to.
   */
  reveal: (id: string, options?: { focus?: boolean | undefined }) => void;
}

/** Letters typed with less than this between them, in ms, make one word. */
const TYPING = 700;

/** What has a press of its own. */
const controls =
  "a,button,input,select,textarea,label,summary,[contenteditable],[role=button],[role=checkbox],[role=switch]";

const idOf = (node: unknown) => (node as TreeNode).id;
const childrenOf = (node: unknown) => (node as TreeNode).children as readonly never[] | undefined;
const moreOf = (node: unknown) => (node as TreeNode).hasChildren;
const labelOf = (node: unknown) => (node as TreeNode).label;
const disabledOf = (node: unknown) => (node as TreeNode).disabled;

/** For typed letters: "e" also finds "Évora". */
const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const rowOf = (target: EventTarget) =>
  (target as Element).closest<HTMLElement>("[data-tree-row]")?.dataset.treeRow;

/** Whether a press is meant for the row, not for a button in it or for a menu that it opened. */
function isForRow({ target, currentTarget, defaultPrevented }: ReactMouseEvent<HTMLElement>) {
  const pressed = target as Element;
  if (defaultPrevented || !currentTarget.contains(pressed)) return false;
  const control = pressed.closest(controls);
  return (
    !control ||
    !currentTarget.contains(control) ||
    control === currentTarget ||
    // A checkbox that is only a picture of the row's state.
    control.closest("[aria-hidden=true]") !== null
  );
}

// ---- Ticks. In a list of a whole tree a node has children here if the next one is a level deeper.

type Rows<Node> = readonly TreeRow<Node>[];

const isLeaf = (rows: Rows<unknown>, at: number) =>
  (rows[at + 1]?.level ?? 0) <= (rows[at] as TreeRow<unknown>).level;

/** The ticked leaves, where a ticked parent stands for all below it that can be ticked. */
function toLeaves<Node>(
  ticked: readonly string[],
  rows: Rows<Node>,
  isOff: (node: Node) => boolean,
): readonly string[] {
  const all = new Set(ticked);
  const branches = new Set<string>();
  const leaves: string[] = [];
  let found = false;
  rows.forEach(({ id, node, parent }, at) => {
    const leaf = isLeaf(rows, at);
    if (all.has(id) && !leaf) {
      found = true;
      all.delete(id);
    } else if (parent === null || !branches.has(parent)) return;
    if (!leaf) branches.add(id);
    else if (!isOff(node)) leaves.push(id);
  });
  return found ? [...new Set([...all, ...leaves])] : ticked;
}

/** Whether each node is ticked, by the leaves below it. */
function tally(rows: Rows<unknown>, ticked: ReadonlySet<string>) {
  const sums = new Map<string, { all: number; on: number }>();
  const states = new Map<string, boolean | "mixed">();
  // From the end, so that children come before their parent.
  for (let at = rows.length - 1; at >= 0; at -= 1) {
    const { id, parent } = rows[at] as TreeRow<unknown>;
    const own = sums.get(id) ?? { all: 1, on: ticked.has(id) ? 1 : 0 };
    states.set(id, own.on === own.all ? true : own.on > 0 && "mixed");
    if (parent === null) continue;
    const sum = sums.get(parent) ?? { all: 0, on: 0 };
    sums.set(parent, { all: sum.all + own.all, on: sum.on + own.on });
  }
  return states;
}

/** Who takes the focus of a row that has gone: the next of its siblings, one before it, or its parent. */
function heirOf(before: Rows<unknown>, id: string, isShown: (id: string) => boolean) {
  let row = before.find((other) => other.id === id);
  while (row) {
    const { parent } = row;
    const siblings = before.filter((other) => other.parent === parent);
    const at = siblings.indexOf(row);
    const near = [...siblings.slice(at + 1), ...siblings.slice(0, at).reverse()];
    const heir = near.find((other) => isShown(other.id))?.id ?? parent;
    if (heir === null || isShown(heir)) return heir;
    row = before.find((other) => other.id === parent);
  }
  return null;
}

const isSame = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((id, at) => id === b[at]);

/**
 * The state and the keys of a tree: what is open, chosen, ticked and in focus. It draws nothing. `rows`
 * is flat, so a tree is drawn like a list, also a virtual one, and each row says how deep it is.
 */
export function useTree<Node extends TreeNode>(options: UseTreeOptions<Node>): UseTreeReturn<Node>;
export function useTree<Node>(
  options: UseTreeOptions<Node> &
    Required<Pick<UseTreeOptions<Node>, "getId" | "getChildren" | "getLabel">>,
): UseTreeReturn<Node>;
export function useTree<Node>({
  nodes,
  getId = idOf,
  getChildren = childrenOf,
  hasChildren = moreOf,
  getLabel = labelOf,
  expanded: expandedProp,
  defaultExpanded,
  onExpandedChange,
  selected: selectedProp,
  defaultSelected = [],
  onSelectedChange,
  selectionMode: mode = "none",
  isDisabled = disabledOf,
  loadChildren,
  onAction,
}: UseTreeOptions<Node>): UseTreeReturn<Node> {
  /** Every node that is here, also under what is closed. Made only when it is asked for. */
  const all = useMemo(() => {
    let rows: TreeRow<Node>[] | undefined;
    return () => {
      rows ??= flattenTree(nodes, { getId, getChildren, hasChildren, expanded: true });
      return rows;
    };
  }, [nodes, getId, getChildren, hasChildren]);
  const openable = () =>
    all()
      .filter((row) => row.hasChildren)
      .map((row) => row.id);

  const [expanded, setExpanded] = useControllableState<readonly string[]>({
    name: "expanded",
    value: expandedProp,
    defaultValue: () => (defaultExpanded === true ? openable() : (defaultExpanded ?? [])),
    onValueChange: (ids) => onExpandedChange?.([...ids]),
  });
  const [selected, setSelected] = useControllableState<readonly string[]>({
    name: "selected",
    value: selectedProp,
    defaultValue: defaultSelected,
    onValueChange: (ids) => onSelectedChange?.([...ids]),
  });
  /** Tells nobody of a change that changes nothing. */
  const change = (
    set: typeof setSelected,
    next: (last: readonly string[]) => readonly string[],
  ): void =>
    set((last) => {
      const ids = next(last);
      return isSame(ids, last) ? last : ids;
    });

  const isOff = (node: Node) => isDisabled(node) === true;
  const ticks = mode === "checkbox";
  const chosen = ticks ? toLeaves(selected, all(), isOff) : mode === "none" ? [] : selected;
  const chosenSet = new Set(chosen);
  const states = ticks ? tally(all(), chosenSet) : undefined;
  const checkedOf = (id: string) => states?.get(id) ?? chosenSet.has(id);

  const shown = useMemo(
    () => flattenTree(nodes, { getId, getChildren, hasChildren, expanded }),
    [nodes, getId, getChildren, hasChildren, expanded],
  );
  const places = useMemo(() => new Map(shown.map((row, at) => [row.id, at])), [shown]);

  // ---- The focus.

  const root = useRef<HTMLElement | null>(null);
  const ref = useCallback((element: HTMLElement | null) => {
    root.current = element;
  }, []);
  /** The row that has the focus or had it last, and whether it is in the tree now. */
  const [focus, setFocus] = useState<{ id: string | null; inside: boolean }>({
    id: null,
    inside: false,
  });
  /** A row to go to that isn't in the page yet. */
  const wanted = useRef<{ id: string; focus: boolean } | null>(null);
  /** The rows of the last render that reached the page. */
  const last = useRef<Rows<Node>>([]);

  /** The first chosen row, or the closed one that holds it. */
  function chosenStop(): string | undefined {
    if (chosen.length === 0) return undefined;
    const found = shown.find(({ id, isOpen }) => {
      const checked = checkedOf(id);
      return checked === true || (checked === "mixed" && !isOpen);
    });
    if (found) return found.id;
    const parents = new Map(all().map((row) => [row.id, row.parent]));
    let id: string | null | undefined = chosen.find((one) => parents.has(one));
    while (id && !places.has(id)) id = parents.get(id);
    return id ?? undefined;
  }
  const former = focus.id !== null && places.has(focus.id) ? focus.id : undefined;
  const stop = (focus.inside ? former : undefined) ?? chosenStop() ?? former ?? shown[0]?.id;

  /** Goes to the wanted row if it is in the page. */
  function arrive() {
    const target = wanted.current;
    if (!target) return;
    const element = [
      ...(root.current?.querySelectorAll<HTMLElement>("[data-tree-row]") ?? []),
    ].find((row) => row.dataset.treeRow === target.id);
    // A virtual list may draw it a little later, but nobody waits to be scrolled.
    if (element || !target.focus) wanted.current = null;
    if (target.focus) element?.focus();
    else element?.scrollIntoView?.({ block: "nearest" });
  }
  function focusRow(id: string) {
    wanted.current = { id, focus: true };
    arrive();
    if (wanted.current) setFocus({ id, inside: true });
  }

  useIsomorphicLayoutEffect(() => {
    const before = last.current;
    last.current = shown;
    if (wanted.current) arrive();
    if (!focus.inside || focus.id === null || places.has(focus.id)) return;
    if (!before.some((row) => row.id === focus.id)) {
      // It never was here: an owner of `expanded` hasn't opened what is above it, or not yet.
      setFocus({ id: null, inside: false });
      return;
    }
    wanted.current = null;
    const heir = heirOf(before, focus.id, (id) => places.has(id)) ?? shown[0]?.id;
    const { activeElement } = (root.current?.getRootNode() ?? {}) as Partial<Document>;
    // The focus of an element that has gone is nowhere. If it is somewhere, it is there for a reason.
    const isLost = !activeElement || activeElement === root.current?.ownerDocument.body;
    if (heir !== undefined && isLost) focusRow(heir);
    else setFocus({ id: heir ?? null, inside: false });
  });

  // ---- Children that have to be fetched.

  /** Only while a node has no children here. A failed one may be tried again once it was closed. */
  const loads = useRef(new Map<string, "loading" | "done" | "failed">());
  const [notes, setNotes] = useState<Readonly<Record<string, { error?: unknown } | undefined>>>({});
  const note = (id: string, next: { error?: unknown } | undefined) =>
    setNotes((before) => ({ ...before, [id]: next }));
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!loadChildren) return;
    for (const { id, node, hasChildren, isOpen } of shown) {
      const state = loads.current.get(id);
      if (state === "loading" || !hasChildren) continue;
      if (getChildren(node)?.length) {
        loads.current.delete(id);
      } else if (state === "failed" && !isOpen) loads.current.delete(id);
      else if (isOpen && !state) {
        loads.current.set(id, "loading");
        note(id, {});
        new Promise((resolve) => resolve(loadChildren(node))).then(
          () => {
            loads.current.set(id, "done");
            note(id, undefined);
          },
          (error: unknown) => {
            loads.current.set(id, "failed");
            note(id, { error: error ?? new Error("The children couldn't be loaded.") });
            if (mounted.current) change(setExpanded, (ids) => ids.filter((other) => other !== id));
          },
        );
      }
    }
  });

  /** What the owner was told, so that one who doesn't take it isn't told for ever. */
  const told = useRef<readonly string[] | null>(null);
  useEffect(() => {
    if (chosen === selected || mode === "none") {
      told.current = null;
    } else if (!told.current || !isSame(told.current, chosen)) {
      told.current = chosen;
      setSelected(chosen);
    }
  });

  // ---- What people do.

  const toggle = useStableCallback((id: string) =>
    setExpanded((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id])),
  );
  const open = (ids: readonly string[]) =>
    change(setExpanded, (before) => [...new Set([...before, ...ids])]);

  /** Where a row of choices began, and where it ends now. */
  const range = useRef<{ from: string; to: string } | null>(null);
  const pointer = useRef("");

  /** The ids from one row to another that can be chosen, both with them. */
  function between(a: string, b: string): string[] {
    const ends = [places.get(a), places.get(b)];
    if (ends[0] === undefined || ends[1] === undefined) return [];
    return shown
      .slice(Math.min(ends[0], ends[1]), Math.max(ends[0], ends[1]) + 1)
      .filter((row) => !isOff(row.node))
      .map((row) => row.id);
  }

  function extendTo(id: string) {
    const from =
      range.current && places.has(range.current.from) ? range.current.from : (stop ?? id);
    const former = range.current ? between(from, range.current.to) : [];
    range.current = { from, to: id };
    change(setSelected, (ids) => [
      ...new Set([...ids.filter((other) => !former.includes(other)), ...between(from, id)]),
    ]);
  }

  /** The leaves at or below a node that can be ticked. */
  function leavesOf(id: string): string[] {
    const rows = all();
    const start = rows.findIndex((row) => row.id === id);
    const { level } = rows[start] as TreeRow<Node>;
    const leaves: string[] = [];
    for (let at = start; at < rows.length; at += 1) {
      const row = rows[at] as TreeRow<Node>;
      if (at > start && row.level <= level) break;
      if (isLeaf(rows, at) && !isOff(row.node)) leaves.push(row.id);
    }
    return leaves;
  }

  /** Chooses a row; ticks it or takes the tick away. `only` leaves no other one chosen. */
  function choose({ id, node }: TreeRow<Node>, only = mode === "single") {
    if (mode === "none" || isOff(node)) return;
    range.current = { from: id, to: id };
    if (only) return change(setSelected, () => [id]);
    const own = ticks ? leavesOf(id) : [id];
    change(setSelected, (ids) => {
      const now = ticks ? toLeaves(ids, all(), isOff) : ids;
      return own.every((one) => now.includes(one))
        ? now.filter((one) => !own.includes(one))
        : [...new Set([...now, ...own])];
    });
  }

  function chooseAll() {
    const rows = all();
    const ids = ticks
      ? rows.filter((row, at) => isLeaf(rows, at) && !isOff(row.node)).map((row) => row.id)
      : between(shown[0]?.id ?? "", shown.at(-1)?.id ?? "");
    change(setSelected, (before) => [...new Set([...before, ...ids])]);
  }

  function act(row: TreeRow<Node>) {
    if (onAction) {
      if (!isOff(row.node)) onAction(row.node);
    } else if (mode !== "none") choose(row);
    else if (row.hasChildren) toggle(row.id);
  }

  const typed = useRef({ word: "", at: 0 });
  /** Goes to the next row whose name begins with what was typed. Says whether there is one. */
  function type(letter: string, from: number): boolean {
    const now = Date.now();
    const going = now - typed.current.at < TYPING ? typed.current.word : "";
    const word = going + fold(letter);
    const labels = shown.map((row) => fold(getLabel(row.node)).trimStart());
    // The same letter again goes from one row to the next, unless a name begins like that.
    const again =
      [...word].every((one) => one === word[0]) && !labels.some((label) => label.startsWith(word));
    const start = going && !again ? from : from + 1;
    const at = [...labels.keys()]
      .map((step) => (start + step) % shown.length)
      .find((place) => labels[place]?.startsWith(again ? (word[0] ?? "") : word));
    // A space that begins or goes on with nothing is the key that chooses.
    if (letter === " " && (!going || at === undefined)) return false;
    typed.current = { word, at: now };
    const row = at === undefined ? undefined : shown[at];
    if (row) focusRow(row.id);
    return true;
  }

  function onKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
    const element = event.target as HTMLElement;
    // Keys in a field or on a button of a row are meant for that.
    const at = places.get(element.dataset?.treeRow ?? "");
    const row = at === undefined ? undefined : shown[at];
    if (at === undefined || !row || event.defaultPrevented || event.nativeEvent.isComposing) return;
    const { key, shiftKey } = event;
    if (event.altKey) return;
    if (event.ctrlKey || event.metaKey) {
      if (letterOf(event) !== "a" || shiftKey || (mode !== "multiple" && !ticks)) return;
      event.preventDefault();
      chooseAll();
      return;
    }

    const goTo = (target: TreeRow<Node> | undefined, extend = false) => {
      if (!target || target === row) return;
      if (extend && mode === "multiple") {
        if (range.current?.to !== row.id) range.current = { from: row.id, to: row.id };
        extendTo(target.id);
      }
      focusRow(target.id);
    };
    const isRtl = getComputedStyle(element).direction === "rtl";
    switch (key) {
      case "ArrowDown":
        goTo(shown[at + 1], shiftKey);
        break;
      case "ArrowUp":
        goTo(shown[at - 1], shiftKey);
        break;
      case "Home":
        goTo(shown[0], shiftKey);
        break;
      case "End":
        goTo(shown.at(-1), shiftKey);
        break;
      case isRtl ? "ArrowLeft" : "ArrowRight":
        if (row.hasChildren && !row.isOpen) open([row.id]);
        else if (shown[at + 1]?.parent === row.id) goTo(shown[at + 1]);
        break;
      case isRtl ? "ArrowRight" : "ArrowLeft":
        if (row.isOpen) toggle(row.id);
        else if (row.parent !== null) goTo(shown[places.get(row.parent) ?? -1]);
        break;
      case "*":
        open(
          shown.filter((one) => one.parent === row.parent && one.hasChildren).map((one) => one.id),
        );
        break;
      case "Enter":
        // A row that is a link goes where it leads. The browser makes a press of it.
        if (!onAction && element.hasAttribute("href")) return;
        if (!event.repeat) act(row);
        break;
      case " ":
        if (event.repeat || type(key, at)) break;
        if (shiftKey && mode === "multiple") extendTo(row.id);
        else choose(row);
        break;
      default:
        if ([...key].length !== 1) return;
        type(key, at);
    }
    event.preventDefault();
  }

  function press(event: ReactMouseEvent<HTMLElement>, row: TreeRow<Node>) {
    if (!isForRow(event)) return;
    if (mode !== "multiple") return mode === "none" ? act(row) : choose(row);
    if (event.shiftKey) {
      if (!isOff(row.node)) extendTo(row.id);
      return;
    }
    // A finger has no key to hold, and a screen reader's press has no pointer.
    const adds =
      event.ctrlKey || event.metaKey || pointer.current === "touch" || event.detail === 0;
    choose(row, !adds);
  }

  const rows = shown.map((row): UseTreeRow<Node> => {
    const loading = notes[row.id];
    return {
      ...row,
      label: getLabel(row.node),
      checked: checkedOf(row.id),
      isDisabled: isOff(row.node),
      isLoading: loading !== undefined && loading.error === undefined,
      // Not when they came another way after all.
      error: getChildren(row.node)?.length ? undefined : loading?.error,
      isTabStop: row.id === stop,
    };
  });

  return {
    rows,
    treeProps: {
      ref,
      role: "tree",
      "aria-multiselectable": mode === "multiple" || ticks || undefined,
      onKeyDown,
      onFocus(event) {
        const id = rowOf(event.target);
        if (id === undefined || !places.has(id)) return;
        wanted.current = null;
        if (!focus.inside || focus.id !== id) setFocus({ id, inside: true });
      },
      onBlur(event) {
        if (event.currentTarget.contains(event.relatedTarget)) return;
        setFocus((now) => ({ ...now, inside: false }));
      },
      onPointerDown(event) {
        pointer.current = event.pointerType;
      },
    },
    rowProps(row) {
      const { id, checked, isDisabled: off } = row;
      const chooses = mode === "single" || mode === "multiple";
      const on = checked === true ? "" : undefined;
      return {
        role: "treeitem",
        tabIndex: row.isTabStop ? 0 : -1,
        "data-tree-row": id,
        "aria-level": row.level,
        "aria-posinset": row.position,
        "aria-setsize": row.setSize,
        "aria-expanded": row.hasChildren ? row.isOpen : undefined,
        "aria-selected": chooses && (on === "" || !off) ? on === "" : undefined,
        "aria-checked": ticks ? checked : undefined,
        "aria-disabled": off || undefined,
        "aria-busy": row.isLoading || undefined,
        "data-open": row.isOpen ? "" : undefined,
        "data-selected": chooses ? on : undefined,
        "data-checked": ticks ? on : undefined,
        "data-indeterminate": checked === "mixed" ? "" : undefined,
        "data-disabled": off ? "" : undefined,
        onClick: (event) => press(event, row),
        onDoubleClick(event) {
          if (mode === "none" || ticks || !isForRow(event)) return;
          if (onAction) act(row);
          else if (row.hasChildren) toggle(id);
        },
      };
    },
    toggleProps: ({ id, hasChildren: opens }) => ({
      "aria-hidden": true,
      // Without children there is only the empty place of an arrow, which belongs to the row.
      onClick(event) {
        if (!opens) return;
        event.preventDefault();
        toggle(id);
      },
      // Two quick presses open and close. The row mustn't take them for its own.
      onDoubleClick(event) {
        if (opens) event.preventDefault();
      },
    }),
    toggle,
    expandAll: useStableCallback(() => open(openable())),
    collapseAll: useStableCallback(() => change(setExpanded, () => [])),
    reveal: useStableCallback((id: string, { focus: takesFocus = false } = {}) => {
      const parents = new Map(all().map((row) => [row.id, row.parent]));
      if (!parents.has(id)) return;
      const above: string[] = [];
      for (let at = parents.get(id); at; at = parents.get(at)) above.push(at);
      open(above);
      wanted.current = { id, focus: takesFocus };
      if (takesFocus) setFocus({ id, inside: true });
      if (places.has(id)) arrive();
    }),
  };
}
