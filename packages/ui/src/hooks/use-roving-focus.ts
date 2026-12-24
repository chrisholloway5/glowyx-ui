"use client";

import {
  type FocusEventHandler,
  type KeyboardEventHandler,
  type MouseEventHandler,
  type RefCallback,
  useRef,
  useState,
} from "react";
import { isFocusable } from "../lib/tabbable.js";
import { useControllableState } from "./use-controllable-state.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";

export interface RovingFocusDetails {
  /** `"keyboard"` for the arrows, Home, End and typing; `"focus"` for a press, Tab or a script. */
  reason: "keyboard" | "focus";
  event: Event;
}

export interface UseRovingFocusOptions {
  /** Which arrows move: left and right, up and down, or all four. Default `"horizontal"`. */
  orientation?: "horizontal" | "vertical" | "both" | undefined;
  /**
   * Makes a grid, in which up and down keep the column. `"auto"` reads the rows from the page, for
   * tiles that wrap. A grid uses all four arrows, whatever the orientation. Default: no grid.
   */
  columns?: number | "auto" | undefined;
  /** The end leads to the beginning, in a grid within the row or the column. Default `true`. */
  loop?: boolean | undefined;
  /** Typing jumps to the item whose `aria-label` or text begins so. Default `false`. */
  typeahead?: boolean | undefined;
  /** Passes over disabled items. With `false` they take the focus, but no press. Default `true`. */
  skipDisabled?: boolean | undefined;
  /** The key of the item last used, when you hold it, or `null`. It doesn't move the focus. */
  active?: string | null | undefined;
  /** The key of the item to begin with. Default `null`, which is the first one. */
  defaultActive?: string | null | undefined;
  /** Called when the focus comes to another item, but not when it leaves the group. */
  onActiveChange?: ((active: string, details: RovingFocusDetails) => void) | undefined;
}

export interface RovingItemOptions {
  /** The chosen item: Tab comes to it, whichever was last used. Default `false`. */
  selected?: boolean | undefined;
  /** Out of use. Default `false`. */
  disabled?: boolean | undefined;
}

export interface RovingRootProps {
  onKeyDown: KeyboardEventHandler<HTMLElement>;
  onKeyUp: KeyboardEventHandler<HTMLElement>;
  onFocus: FocusEventHandler<HTMLElement>;
  onBlur: FocusEventHandler<HTMLElement>;
  onClickCapture: MouseEventHandler<HTMLElement>;
}

export interface RovingItemProps {
  ref: RefCallback<HTMLElement>;
  tabIndex: 0 | -1;
  disabled?: true | undefined;
  "aria-disabled"?: true | undefined;
}

export interface UseRovingFocusReturn {
  /** For the element round the items. */
  rootProps: RovingRootProps;
  /** For each item, by a key of its own. Call it in the component that calls the hook. */
  itemProps: (key: string, options?: RovingItemOptions) => RovingItemProps;
  /** The key of the item that Tab comes to, or `null` when there is none. */
  active: string | null;
}

/** How long a pause ends a typed word, in milliseconds. */
const TYPING_PAUSE = 750;

/** Input types on which the arrows and letters do nothing by themselves. */
const PRESSED = /^(button|checkbox|color|file|image|reset|submit)$/;

const isRtl = (element: Element) => getComputedStyle(element).direction === "rtl";

/** Whether the control that has the focus needs this key for itself. */
function keepsKey(target: Element, key: string): boolean {
  if (
    target.closest(
      'select, textarea, audio, video, [contenteditable]:not([contenteditable="false" i])',
    )
  ) {
    return true;
  }
  if (target.localName !== "input") return false;
  const { type, selectionStart, selectionEnd, value } = target as HTMLInputElement;
  if (PRESSED.test(type)) return false;
  // Numbers, dates, sliders and radio buttons have no selection, and use the arrows. So does a list.
  if (selectionStart === null || target.matches('[list], [role="combobox"]')) return true;
  if (key === "ArrowUp" || key === "ArrowDown") return false;
  if (key !== "ArrowLeft" && key !== "ArrowRight") return true;
  const edge = (key === "ArrowRight") !== isRtl(target) ? value.length : 0;
  return selectionStart !== edge || selectionEnd !== edge;
}

/** Without case and accents, so that "o" finds "Österreich". */
const fold = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").replace(/\s+/g, " ").toLowerCase();

const inPageOrder = (a: Element, b: Element) =>
  a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;

/** The rows as they are drawn: a new one begins where an item stands further back, or below. */
function drawnRows(order: readonly string[], boxOf: (key: string) => DOMRect, rtl: boolean) {
  const rows: string[][] = [];
  let last: DOMRect | undefined;
  for (const key of order) {
    const box = boxOf(key);
    // 1px for how browsers round.
    const goesOn =
      last &&
      box.top < last.bottom - 1 &&
      (rtl ? box.right < last.right - 1 : box.left > last.left + 1);
    if (goesOn) rows.at(-1)?.push(key);
    else rows.push([key]);
    last = box;
  }
  return rows;
}

/** The row and the column of an item in a grid. */
function gridLines(
  order: readonly string[],
  from: string,
  columns: number | "auto",
  elementOf: (key: string) => Element | undefined,
  rtl: boolean,
): { row: readonly string[]; column: readonly string[] } {
  if (columns !== "auto") {
    const width = Math.max(1, Math.floor(columns) || 1);
    const at = order.indexOf(from);
    const start = at - (at % width);
    return {
      row: order.slice(start, start + width),
      column: order.filter((_, index) => index % width === at % width),
    };
  }
  const boxes = new Map<string, DOMRect>();
  for (const key of order) {
    const box = elementOf(key)?.getBoundingClientRect();
    if (box && (box.width > 0 || box.height > 0)) boxes.set(key, box);
  }
  const boxOf = (key: string) => boxes.get(key) as DOMRect;
  const own = boxes.get(from);
  if (!own) return { row: [from], column: [from] };
  const rows = drawnRows([...boxes.keys()], boxOf, rtl);
  const shared = (key: string) =>
    Math.min(own.right, boxOf(key).right) - Math.max(own.left, boxOf(key).left);
  const column = rows.flatMap((row) => {
    if (row.includes(from)) return [from];
    const best = row.reduce((a, b) => (shared(b) > shared(a) ? b : a));
    return shared(best) > 0 ? [best] : [];
  });
  return { row: rows.find((row) => row.includes(from)) ?? [from], column };
}

/** The first item that will do, from the one after `from` on. */
function nextIn(
  line: readonly string[],
  from: number,
  step: 1 | -1,
  loop: boolean,
  willDo: (key: string) => boolean,
): string | undefined {
  const count = line.length;
  for (let n = 1; n <= count; n++) {
    let index = from + n * step;
    if (loop) index = (index + n * count) % count;
    const key = line[index];
    if (key === undefined) return undefined;
    if (willDo(key)) return key;
  }
  return undefined;
}

const isSame = (a: ReadonlyMap<string, Element>, b: ReadonlyMap<string, Element>) =>
  a.size === b.size && [...a].every(([key, element]) => b.get(key) === element);

/** The elements by key, outside of React. */
function createItems(setRound: (next: (round: object) => object) => void) {
  const elements = new Map<string, HTMLElement>();
  /** What the group's last effect saw, and in which round. */
  let settled: { elements: ReadonlyMap<string, HTMLElement>; round: object } | undefined;
  // Asked once all refs are set. One written in place is taken off and put on again with every
  // render: nothing has changed then, and a render for it would lead to the next without end.
  const nextRound = (round: object) => {
    if (!settled) return round;
    return isSame(elements, settled.elements) ? settled.round : {};
  };
  const refs = new Map<string, RefCallback<HTMLElement>>();
  return {
    elements,
    settle(round: object) {
      settled = { elements: new Map(elements), round };
    },
    order: () =>
      [...elements].sort(([, a], [, b]) => (a === b ? 0 : inPageOrder(a, b))).map(([key]) => key),
    refOf(key: string) {
      let ref = refs.get(key);
      if (!ref) {
        ref = (element) => {
          if (element) elements.set(key, element);
          else elements.delete(key);
          // The item may have come or gone without a render of the group.
          setRound(nextRound);
        };
        refs.set(key, ref);
      }
      return ref;
    },
    /** The item that an element is in, the innermost one. */
    keyAt(target: EventTarget, root: Element): string | undefined {
      // React also brings the events of a portal, which stands elsewhere in the page.
      if (!root.contains(target as Node)) return undefined;
      const byElement = new Map<Element | null, string>();
      for (const [key, element] of elements) byElement.set(element, key);
      for (let at = target as Element | null; at && at !== root; at = at.parentElement) {
        const key = byElement.get(at);
        if (key !== undefined) return key;
      }
      return undefined;
    },
  };
}

/**
 * Makes a group of controls one stop for Tab, with the arrow keys to move inside it. It sets no role:
 * the group needs one that fits, and a name.
 */
export function useRovingFocus({
  orientation = "horizontal",
  columns,
  loop = true,
  typeahead = false,
  skipDisabled = true,
  active: activeProp,
  defaultActive = null,
  onActiveChange,
}: UseRovingFocusOptions = {}): UseRovingFocusReturn {
  const [lastUsed, setLastUsed] = useControllableState<string | null, [RovingFocusDetails]>({
    value: activeProp,
    defaultValue: defaultActive,
    onValueChange: (key, details) => {
      if (key !== null) onActiveChange?.(key, details);
    },
    name: "active",
  });
  /** Another one makes the group render, and with it the effect below look at the items again. */
  const [round, setRound] = useState({});
  const [items] = useState(() => createItems(setRound));
  /** The item that has the focus, or holds what has it. */
  const [focused, setFocused] = useState<string | null>(null);
  /** Where Tab comes in. `undefined` until the page was read: without a script Tab reaches all. */
  const [stop, setStop] = useState<string | null | undefined>(undefined);
  /** What the last effect saw, to know who stood beside an item that is gone. */
  const seen = useRef({
    order: [] as string[],
    lastUsed,
    used: lastUsed,
    stop: null as typeof stop,
  });
  const typed = useRef({ text: "", at: 0, space: false });

  /** What this render says of its items. Its own, so that a render thrown away leaves nothing. */
  const said = new Map<string, RovingItemOptions>();
  const isAllowed = (key: string) =>
    items.elements.has(key) && !(skipDisabled && said.get(key)?.disabled);
  const isUsable = (key: string) =>
    isAllowed(key) && isFocusable(items.elements.get(key) as HTMLElement);

  useIsomorphicLayoutEffect(() => {
    const { elements } = items;
    const order = items.order();
    const before = seen.current;
    /** The one that takes the place of an item: the next, or at the end the one before. */
    const heirOf = (key: string) => {
      const at = before.order.indexOf(key);
      if (at < 0) return undefined;
      return (
        nextIn(before.order, at, 1, false, isUsable) ??
        nextIn(before.order, at, -1, false, isUsable)
      );
    };

    let used = before.lastUsed === lastUsed ? before.used : lastUsed;
    if (before.stop && !elements.has(before.stop)) used = heirOf(before.stop) ?? used;
    else if (used !== null && !elements.has(used)) used = heirOf(used) ?? used;

    let next: string | null | undefined = focused;
    const holder = focused === null ? undefined : elements.get(focused);
    const root = holder?.getRootNode() as Document | ShadowRoot | undefined;
    const hasFocus = !!holder?.contains(root?.activeElement ?? null);
    if (focused !== null && !(hasFocus && isUsable(focused))) {
      const heir = holder && isUsable(focused) ? focused : heirOf(focused);
      const element = heir === undefined ? undefined : elements.get(heir);
      const { activeElement, body } = element?.ownerDocument ?? document;
      // Somebody else may have taken the focus on already.
      const isLost = hasFocus || !activeElement || activeElement === body;
      if (heir !== undefined && element && isLost) {
        used = next = heir;
        element.focus();
        // A window in the background tells nobody of it.
        setFocused(heir);
      } else {
        next = null;
        setFocused(null);
      }
    }
    if (!next) {
      const wanted = [...order.filter((key) => said.get(key)?.selected), used, ...order].filter(
        (key) => key !== null,
      );
      // In a group that is hidden as a whole none can be focused, and one has to be ready.
      next = wanted.find(isUsable) ?? wanted.find(isAllowed) ?? null;
      setStop(next);
    }
    items.settle(round);
    seen.current = { order, lastUsed, used, stop: next };
  });

  const moveTo = (key: string | undefined, event: Event) => {
    if (key === undefined) return;
    setLastUsed(key, { reason: "keyboard", event });
    items.elements.get(key)?.focus();
  };

  /** Finds the item for one more typed letter. */
  const find = (letter: string, from: string): string | undefined => {
    const now = Date.now();
    const text = (now - typed.current.at < TYPING_PAUSE ? typed.current.text : "") + fold(letter);
    typed.current = { text, at: now, space: letter === " " };
    const order = items.order();
    const at = order.indexOf(from);
    const search = (start: string, first: number) =>
      nextIn(order, first, 1, true, (key) => {
        const element = items.elements.get(key);
        const name = element?.getAttribute("aria-label") || element?.textContent || "";
        return fold(name).trimStart().startsWith(start) && isUsable(key);
      });
    const letters = [...text];
    const one = letters[0] ?? "";
    // A longer word may still be the one of the item we are on.
    const found = search(text, letters.length > 1 ? at - 1 : at);
    if (found === undefined && letters.every((other) => other === one)) return search(one, at);
    return found;
  };

  const rootProps: RovingRootProps = {
    onKeyDown(event) {
      const { key, target, currentTarget: root, nativeEvent } = event;
      typed.current.space = false;
      if (event.defaultPrevented || nativeEvent.isComposing) return;
      const from = items.keyAt(target, root);
      if (from === undefined || keepsKey(target as Element, key)) return;

      const isGrid = columns !== undefined;
      const isEnd = key === "Home" || key === "End";
      if (event.altKey || event.metaKey || (event.ctrlKey && !(isGrid && isEnd))) return;

      const isTyping = typed.current.text !== "" && Date.now() - typed.current.at < TYPING_PAUSE;
      // Space presses the item, unless it stands within a word.
      if (typeahead && [...key].length === 1 && (key !== " " || isTyping)) {
        event.preventDefault();
        moveTo(find(key, from), nativeEvent);
        return;
      }

      const isSideways = key === "ArrowLeft" || key === "ArrowRight";
      const isUpright = key === "ArrowUp" || key === "ArrowDown";
      if (event.shiftKey || !(isEnd || isSideways || isUpright)) return;
      if (!isGrid && isSideways && orientation === "vertical") return;
      if (!isGrid && isUpright && orientation === "horizontal") return;

      event.preventDefault();
      typed.current.text = "";
      const rtl = isRtl(root);
      const order = items.order();
      const { row, column } =
        isGrid && !event.ctrlKey
          ? gridLines(order, from, columns, (item) => items.elements.get(item), rtl)
          : { row: order, column: order };
      if (isEnd) {
        const isHome = key === "Home";
        const start = isHome ? -1 : row.length;
        moveTo(nextIn(row, start, isHome ? 1 : -1, false, isUsable), nativeEvent);
        return;
      }
      const line = isUpright ? column : row;
      const isForward = isUpright ? key === "ArrowDown" : (key === "ArrowRight") !== rtl;
      moveTo(nextIn(line, line.indexOf(from), isForward ? 1 : -1, loop, isUsable), nativeEvent);
    },
    // Firefox presses a button when Space comes up, whatever was done when it went down.
    onKeyUp(event) {
      if (event.key === " " && typed.current.space) event.preventDefault();
    },
    onFocus({ target, currentTarget, nativeEvent }) {
      const key = items.keyAt(target, currentTarget);
      setFocused(key ?? null);
      if (key !== undefined) setLastUsed(key, { reason: "focus", event: nativeEvent });
    },
    onBlur({ target, relatedTarget, currentTarget }) {
      // The whole window has gone to the background: the item gets the focus back with it.
      if ((currentTarget.getRootNode() as Document | ShadowRoot).activeElement === target) return;
      if (!currentTarget.contains(relatedTarget)) setFocused(null);
    },
    onClickCapture(event) {
      const key = items.keyAt(event.target, event.currentTarget);
      if (key === undefined) return;
      if (said.get(key)?.disabled) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      // Safari doesn't focus a button that is pressed.
      setLastUsed(key, { reason: "focus", event: event.nativeEvent });
    },
  };

  const active = focused ?? (stop === undefined ? lastUsed : stop);

  return {
    rootProps,
    itemProps(key, options = {}) {
      // eslint-disable-next-line -- it is called while rendering, and all who read this come later
      said.set(key, options);
      const isOut = options.disabled === true;
      const isStop = stop === undefined ? !(isOut && skipDisabled) : key === active;
      return {
        ref: items.refOf(key),
        tabIndex: isStop ? 0 : -1,
        ...(isOut && { "aria-disabled": true as const }),
        ...(isOut && skipDisabled && { disabled: true as const }),
      };
    },
    active,
  };
}
