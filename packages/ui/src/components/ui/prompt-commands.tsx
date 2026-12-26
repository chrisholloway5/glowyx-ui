"use client";

import { cn } from "cn";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useSteadyPending } from "../../hooks/use-steady-pending.js";
import { hotkeyParts } from "../../lib/hotkey.js";
import { MatchText, matchScore, rankItems } from "../../lib/match-score.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { Kbd } from "./kbd.js";
import { PreviewCard, PreviewCardContent, type PreviewCardContentProps } from "./preview-card.js";
import { usePromptInput } from "./prompt-input.js";
import { Skeleton } from "./skeleton.js";

type Size = "sm" | "md" | "lg";

/** Items that stand together under a heading. */
export interface PromptCommandsItemGroup<Item> {
  /** The heading, which also names the group for screen readers. */
  label?: string | undefined;
  items: readonly Item[];
}

/** What an item may hold to be drawn and found without more props. It may be of another form too. */
export interface PromptCommand {
  /** What tells it from the others. Default: its `label`. */
  id?: string | number | undefined;
  label: string;
  /** A line in smaller type below the name. */
  description?: string | undefined;
  icon?: ReactNode | undefined;
  /** Keys that do the same, such as `"mod+k"`. They are shown, and binding them is yours. */
  shortcut?: string | undefined;
  /** Other words that find it. They aren't shown. */
  keywords?: readonly string[] | undefined;
  /** Whether it can't be used now. It is dimmed, and the arrow keys pass it. */
  disabled?: boolean | undefined;
}

/** The words that it says itself. */
export interface PromptCommandsLabels {
  /** Said when the list opens. Default `"5 suggestions, use the arrow keys"`. */
  opened: (count: number) => string;
  /** Said when typing has changed their number. Default `"2 suggestions"`, or `"No results"`, which is also shown. */
  results: (count: number) => string;
  /** Said while results are on their way. Default `"Loading"`. */
  loading: string;
}

export interface PromptCommandsOwnProps<Item> {
  /** The sign that opens the list, such as `"/"`, `"@"` or `"#"`. */
  trigger: string;
  /**
   * Where the sign counts: `"start"` only as the first letter of the text, `"word"` wherever a word
   * begins. Default `"start"` for a slash, else `"word"`.
   */
  at?: "start" | "word" | undefined;
  /** The items, or groups of them: `{ label, items }`. */
  items: readonly Item[] | readonly PromptCommandsItemGroup<Item>[];
  /** Called with the item that was chosen, after the text has changed. */
  onItemClick?: ((item: Item) => void) | undefined;
  /**
   * The text that takes the place of what was typed. `null` only takes that out, for a command that
   * acts. Default: the sign and the name, as in `"/summarise"`.
   */
  insert?: ((item: Item) => string | null) | undefined;
  /** Called with what stands behind the sign, when the list opens and as people type. */
  onQueryChange?: ((query: string) => void) | undefined;
  /**
   * Which items show: `"rank"` finds them by name and keywords and puts the best first, a function
   * answers for each, and `null` shows all, for a server that searches. Default `"rank"`.
   */
  filter?: "rank" | null | ((item: Item, query: string) => boolean) | undefined;
  /** The most items to draw. Default `50`. */
  limit?: number | undefined;
  /** Whether results are on their way. Until they are here, Enter takes only what somebody has gone to. Default `false`. */
  loading?: boolean | undefined;
  /** The name of an item, which is searched and shown. Default: a text itself, or the item's `label`. */
  itemToStringLabel?: ((item: Item) => string) | undefined;
  /** Other words that find an item. Default: its `keywords`. */
  itemToKeywords?: ((item: Item) => readonly string[] | undefined) | undefined;
  /** Whether an item can't be used now. Default: its `disabled`. */
  isItemDisabled?: ((item: Item) => boolean) | undefined;
  /** Draws one item, as a `PromptCommandsItem`. It needs no `key`. */
  children?: ((item: Item) => ReactNode) | undefined;
  /** Draws a group your own way: put `rows` in a `PromptCommandsGroup`. */
  renderGroup?: ((group: PromptCommandsItemGroup<Item>, rows: ReactNode) => ReactNode) | undefined;
  /** What stands there when nothing fits. `null` closes the list then. Default `<PromptCommandsEmpty />`. */
  empty?: ReactNode | undefined;
  /** The name of the list. Default `"Suggestions"`. */
  label?: string | undefined;
  /** The size of the rows. Default: that of the PromptInput. */
  size?: Size | undefined;
  /** The words it says itself, for another language. */
  labels?: Partial<PromptCommandsLabels> | undefined;
}
export type PromptCommandsProps<Item = PromptCommand> = PromptCommandsOwnProps<Item> &
  Omit<PreviewCardContentProps, keyof PromptCommandsOwnProps<Item>>;

const english: PromptCommandsLabels = {
  opened: (count) => `${english.results(count)}, use the arrow keys`,
  results: (count) =>
    count === 0 ? "No results" : count === 1 ? "1 suggestion" : `${count} suggestions`,
  loading: "Loading",
};

/** A word that is being typed: where its sign stands, and what is behind it. */
interface Word {
  start: number;
  query: string;
}

/** A space, an opening bracket or quote, or a letter of a script that is written without spaces. */
const beforeWord =
  /[\s([{«„“‘"'¿¡\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Thai}\p{sc=Lao}\p{sc=Khmer}\p{sc=Myanmar}]$/u;
const wordCanStart = (before: string) => before === "" || beforeWord.test(before);

/** The word before the caret, if it begins with the sign. Not "user@example.org", nor "and/or". */
function readWord(before: string, trigger: string, at: "start" | "word"): Word | null {
  const start = before.lastIndexOf(trigger);
  if (start < 0) return null;
  const query = before.slice(start + trigger.length);
  const lead = before.slice(0, start);
  if (/\s/.test(query) || !(at === "start" ? lead.trim() === "" : wordCanStart(lead))) return null;
  return { start, query };
}

const findBoxIn = (form: HTMLFormElement | null) =>
  form?.querySelector<HTMLTextAreaElement>("[data-slot=prompt-input-textarea]");

/** The last one stays while the list fades out, or its rows would change on the way. */
interface TypedWord extends Word {
  open: boolean;
  /** Another one each time the list opens or the query changes. */
  turn: number;
  /** That of the PromptInput. */
  size: Size;
}

const isGroup = (entry: unknown): entry is PromptCommandsItemGroup<unknown> =>
  Array.isArray((entry as { items?: unknown } | null | undefined)?.items);
const fieldsOf = (item: unknown): Partial<PromptCommand> =>
  typeof item === "object" && item !== null ? item : {};
const labelOf = (item: unknown) => String(fieldsOf(item).label ?? item);
const keywordsOf = (item: unknown) => fieldsOf(item).keywords;
const isDisabled = (item: unknown) => fieldsOf(item).disabled === true;

interface Row {
  id: string;
  item: unknown;
  label: string;
  disabled: boolean;
}

interface ListState {
  size: Size;
  query: string;
  words: PromptCommandsLabels;
  active: string | undefined;
  goTo: (row: Row) => void;
  choose: (row: Row) => void;
}
const ListContext = createContext<ListState | null>(null);
const RowContext = createContext<Row | null>(null);
const GroupContext = createContext<PromptCommandsItemGroup<unknown> | null>(null);

/** How to open each list of a PromptInput, by its sign. A PromptInput is known by its `focus`, which it keeps. */
const openers = new WeakMap<() => void, Map<string, () => void>>();

export interface UsePromptCommandsReturn {
  /** Opens the list of this sign as if it were typed, and gives the text box the focus. */
  openList: (trigger: string) => void;
}

/** For a button in the PromptInput that opens a list, for those who don't know its sign. */
export function usePromptCommands(): UsePromptCommandsReturn {
  const { focus } = usePromptInput();
  const openList = useCallback((trigger: string) => openers.get(focus)?.get(trigger)?.(), [focus]);
  return useMemo(() => ({ openList }), [openList]);
}

function PromptCommandsRoot(
  {
    trigger,
    at = trigger === "/" ? "start" : "word",
    items,
    onItemClick,
    insert,
    onQueryChange,
    filter = "rank",
    limit = 50,
    loading = false,
    itemToStringLabel = labelOf,
    itemToKeywords = keywordsOf,
    isItemDisabled = isDisabled,
    children,
    renderGroup,
    empty = <PromptCommandsEmpty />,
    label = "Suggestions",
    size,
    labels,
    side = "top",
    className,
    ...props
  }: PromptCommandsProps<unknown>,
  ref: ForwardedRef<HTMLDivElement>,
) {
  const id = useId();
  const { text, insertText, focus } = usePromptInput();
  const words = { ...english, ...labels };
  const { announce, region } = useAnnounce();

  const place = useRef<HTMLSpanElement>(null);
  const form = useRef<HTMLFormElement | null>(null);
  const findBox = () => findBoxIn(form.current);

  const [word, setWord] = useState<TypedWord>({
    start: 0,
    query: "",
    open: false,
    turn: 0,
    size: "md",
  });
  /** What the list stays closed for, and where that stands: a sign after Escape, or what was put in. */
  const closed = useRef<{ start: number; text: string } | null>(null);
  const composing = useRef(false);

  /** Reads the text box itself: it has the caret, and what was typed a moment ago. */
  const look = useStableCallback(() => {
    const box = findBox();
    if (!box || composing.current) return;
    // React hasn't heard of this letter yet, and a render now would take it out of the box again. The
    // effect for `text` looks once it has.
    if (box.value !== text.replace(/\r\n?/g, "\n")) return;
    // So after Undo, or a letter less, one can choose again.
    if (closed.current && !box.value.startsWith(closed.current.text, closed.current.start)) {
      closed.current = null;
    }
    const { activeElement } = box.getRootNode() as Document | ShadowRoot;
    const here = activeElement === box && box.selectionStart === box.selectionEnd;
    const read = here ? readWord(box.value.slice(0, box.selectionStart), trigger, at) : null;
    const next = read?.start === closed.current?.start ? null : read;
    const promptSize = (form.current?.dataset.size as Size | undefined) ?? "md";
    setWord((last) => {
      if (!next) return last.open ? { ...last, open: false } : last;
      if (last.open && last.start === next.start && last.query === next.query) return last;
      return { ...next, open: true, turn: last.turn + 1, size: promptSize };
    });
  });

  const { query } = word;
  const found = useMemo(() => {
    const given = (isGroup(items[0]) ? items : [{ items }]) as PromptCommandsItemGroup<unknown>[];
    const naming = {
      itemToStringLabel,
      itemToKeywords: (item: unknown) => itemToKeywords(item) ?? [],
      limit,
    };
    const fits = filter as (item: unknown, query: string) => boolean;
    const matching =
      query && filter === "rank"
        ? rankItems(given, query, naming)
        : // Without a query it only cuts the list.
          rankItems(
            query && filter
              ? given.map((group) => ({
                  ...group,
                  items: group.items.filter((item) => fits(item, query)),
                }))
              : given,
            "",
            naming,
          );
    const seen = new Set<string>();
    return matching
      .filter((group) => group.items.length > 0)
      .map((group) => ({
        group,
        rows: group.items.map((item): Row => {
          const label = itemToStringLabel(item);
          // No spaces, which would end an id where it is named.
          const wanted = `${id}-${fieldsOf(item).id ?? label}`.replace(/\s/g, "_");
          let own = wanted;
          for (let n = 2; seen.has(own); n += 1) own = `${wanted}-${n}`;
          seen.add(own);
          return { id: own, item, label, disabled: isItemDisabled(item) };
        }),
      }));
  }, [items, query, filter, limit, itemToStringLabel, itemToKeywords, isItemDisabled, id]);
  const rows = found.flatMap((section) => section.rows);
  const count = rows.length;
  const usable = rows.filter((row) => !row.disabled);

  const open = word.open && (rows.length > 0 || loading || empty !== null);
  const busy = useSteadyPending(open && loading, { delay: 150, minimum: 300 });

  /** The row that somebody has gone to. It holds until the query changes. */
  const [choice, setChoice] = useState<{ id: string; turn: number } | null>(null);
  const chosen = usable.find((row) => row.id === choice?.id && word.turn === choice.turn);
  const active = chosen ?? usable[0];
  const goTo = (row: Row) => setChoice({ id: row.id, turn: word.turn });

  const close = (text = trigger) => {
    // Where nothing was put in, the next sign there is a new one.
    closed.current = text ? { start: word.start, text } : null;
    setWord((last) => ({ ...last, open: false }));
  };

  const choose = (row: Row) => {
    const box = findBox();
    if (!box || !open) return;
    const caret = word.start + trigger.length + word.query.length;
    // All of the word, also when somebody has clicked into it.
    const end = caret + (/^[\p{L}\p{N}\p{M}_-]*/u.exec(box.value.slice(caret))?.[0].length ?? 0);
    const piece = insert ? insert(row.item) : `${trigger}${row.label}`;
    const spaced =
      piece === null || /\s$|^$/.test(piece) || /^[\s.,;:!?)\]}»”’"']/.test(box.value.slice(end));
    close(piece ?? "");
    // It needs the focus for Undo to take the text out again.
    focus();
    box.setSelectionRange(word.start, end);
    insertText(spaced ? (piece ?? "") : `${piece} `);
    onItemClick?.(row.item);
  };

  const openList = useStableCallback(() => {
    const box = findBox();
    if (!box || box.disabled || box.readOnly) return;
    closed.current = null;
    // Browsers have the caret at the start of a box that nobody has been in.
    if (!box.matches(":focus") && box.selectionEnd === 0) {
      box.setSelectionRange(box.value.length, box.value.length);
    }
    focus();
    if (at === "start") {
      // Behind the command that is there already, else before the text.
      const first = /^\s*\S*/.exec(box.value)?.[0] ?? "";
      const there = readWord(first, trigger, at) ? first.length : 0;
      box.setSelectionRange(there, there);
    }
    const before = box.value.slice(0, box.selectionStart);
    if (!readWord(before, trigger, at)) {
      const lead = at === "start" || wordCanStart(before) ? "" : " ";
      // What follows isn't a part of the word.
      const tail = /^\S/.test(box.value.slice(box.selectionEnd)) ? " " : "";
      insertText(lead + trigger + tail);
      const caret = before.length + lead.length + trigger.length;
      if (tail) box.setSelectionRange(caret, caret);
    }
    look();
  });
  useEffect(() => {
    const lists = openers.get(focus) ?? new Map<string, () => void>();
    openers.set(focus, lists);
    lists.set(trigger, openList);
    return () => {
      if (lists.get(trigger) === openList) lists.delete(trigger);
    };
  }, [focus, trigger, openList]);

  /** The key that chose, while it is held: its repeats would make lines, or leave the box. */
  const held = useRef<string | null>(null);
  const onKeyDown = useStableCallback((event: KeyboardEvent) => {
    if (event.target !== findBox()) return;
    const { key } = event;
    if (event.repeat && held.current === key) {
      event.preventDefault();
      return;
    }
    held.current = null;
    if (!open || event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
    // Ctrl+Enter sends, and Shift with an arrow marks text.
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    if (key === "Escape") {
      event.preventDefault();
      // Not for the dialog that the prompt may stand in.
      event.stopPropagation();
      close();
      return;
    }
    if (key === "Enter" || key === "Tab") {
      // The first row still belongs to the query before.
      const waits = loading && !chosen;
      if (!(active && !waits) && !(waits && key === "Enter")) return;
      event.preventDefault();
      held.current = key;
      if (active && !waits) choose(active);
      return;
    }
    const last = usable.length - 1;
    const now = active ? usable.indexOf(active) : -1;
    const next = {
      ArrowDown: now === last ? 0 : now + 1,
      ArrowUp: now <= 0 ? last : now - 1,
      Home: 0,
      End: last,
    }[key];
    const row = next === undefined ? undefined : usable[next];
    if (!row) return;
    event.preventDefault();
    goTo(row);
    const page = (event.target as Node).getRootNode() as Document | ShadowRoot;
    const element = page.getElementById(row.id);
    element?.scrollIntoView?.({ block: "nearest" });
    // Up to the heading, and not only to the row under it.
    if (row === usable[0]) element?.closest("[role=listbox]")?.scrollTo?.({ top: 0 });
  });

  useEffect(() => {
    form.current = place.current?.closest("form") ?? null;
    const own = form.current;
    if (!own) return;
    const page = own.ownerDocument;
    const later = () => queueMicrotask(look);
    const compose = (event: Event) => {
      composing.current = event.type === "compositionstart";
      look();
    };
    const listeners: [EventTarget, string, (event: Event) => void, boolean?][] = [
      // On its way down, before the text box itself takes Enter for sending.
      [own, "keydown", onKeyDown as (event: Event) => void, true],
      [own, "keyup", look],
      [own, "click", look],
      // The next element has the focus only after it.
      [own, "focusin", later],
      [own, "focusout", later],
      [own, "compositionstart", compose],
      [own, "compositionend", compose],
      [page, "selectionchange", look],
    ];
    for (const [target, type, listener, capture] of listeners)
      target.addEventListener(type, listener, capture);
    return () => {
      for (const [target, type, listener, capture] of listeners)
        target.removeEventListener(type, listener, capture);
    };
  }, [look, onKeyDown]);

  // A text that was put in, sent or cleared: the caret is in its place by now.
  // biome-ignore lint/correctness/useExhaustiveDependencies: another text is what this is for
  useEffect(look, [look, text]);

  const ask = useStableCallback(onQueryChange);
  useEffect(() => {
    if (word.open) ask(word.query);
  }, [word, ask]);

  // The text box keeps its role: with that of a combobox some screen readers take it for one line. So
  // these are written past React, on what PromptInputTextarea draws.
  const listId = `${id}-list`;
  const shown = open && rows.length > 0;
  const activeId = active?.id;
  useEffect(() => {
    const box = findBoxIn(form.current);
    if (!open || !box) return;
    box.setAttribute("aria-autocomplete", "list");
    return () => box.removeAttribute("aria-autocomplete");
  }, [open]);
  useEffect(() => {
    const box = findBoxIn(form.current);
    if (!shown || !box) return;
    box.setAttribute("aria-controls", listId);
    if (activeId) box.setAttribute("aria-activedescendant", activeId);
    return () => {
      box.removeAttribute("aria-controls");
      box.removeAttribute("aria-activedescendant");
    };
  }, [shown, listId, activeId]);

  // It would jump over the prompt and back as its height changes with each letter.
  const popup = useRef<HTMLDivElement>(null);
  const popupRef = useMergedRefs(popup, ref);
  const [stays, setStays] = useState<PreviewCardContentProps["side"]>();
  const wasOpen = useRef(false);
  useIsomorphicLayoutEffect(() => {
    // The popup still says where it stood until now.
    if (open) {
      setStays(wasOpen.current ? (popup.current?.dataset.side as typeof stays) : undefined);
    }
    wasOpen.current = open;
  }, [open, loading, count, word.turn]);

  const heard = useRef(false);
  const say = useStableCallback(() => {
    if (!open) announce("");
    else if (loading) announce(words.loading);
    else announce(heard.current || count === 0 ? words.results(count) : words.opened(count));
    heard.current = open && (heard.current || !loading);
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: each of them is news
  useEffect(say, [say, open, loading, count]);

  const ownSize = size ?? word.size;
  const state: ListState = { size: ownSize, query, words, active: activeId, goTo, choose };

  const draw = ({ group, rows }: (typeof found)[number], index: number) => {
    const drawn = rows.map((row) => (
      <RowContext.Provider key={row.id} value={row}>
        {children ? children(row.item) : <PromptCommandsItem />}
      </RowContext.Provider>
    ));
    return (
      <GroupContext.Provider key={`${group.label} ${index}`} value={group}>
        {renderGroup ? (
          renderGroup(group, drawn)
        ) : group.label === undefined ? (
          drawn
        ) : (
          <PromptCommandsGroup>{drawn}</PromptCommandsGroup>
        )}
      </GroupContext.Provider>
    );
  };

  return (
    <>
      <span ref={place} data-slot="prompt-commands-place" className="contents">
        {region}
      </span>
      {/* Not a Popover, which looks after the focus: it stays in the text. */}
      <PreviewCard open={open}>
        <PreviewCardContent
          ref={popupRef}
          data-slot="prompt-commands"
          data-size={ownSize}
          data-loading={busy ? "" : undefined}
          anchor={form}
          align="start"
          sideOffset={8}
          {...props}
          side={stays ?? side}
          onMouseDown={(event) => {
            props.onMouseDown?.(event);
            // The focus stays in the text, and with it the keyboard of a phone.
            event.preventDefault();
          }}
          className={(popup) =>
            cn(
              "w-(--anchor-width) overflow-visible p-0",
              // Not faded: the smaller words would be too faint to read.
              "data-loading:text-muted-foreground",
              typeof className === "function" ? className(popup) : className,
            )
          }
        >
          <ListContext.Provider value={state}>
            {rows.length > 0 ? (
              <div
                id={listId}
                role="listbox"
                aria-label={label}
                data-slot="prompt-commands-list"
                // Browsers let Tab stop at whatever scrolls. While there is a row, Tab chooses it.
                tabIndex={0}
                className="max-h-[min(23rem,var(--available-height))] scroll-py-1 overflow-y-auto overscroll-contain rounded-[inherit] p-1 [scrollbar-color:var(--input)_transparent] focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-inset focus-visible:ring-ring"
              >
                {found.map(draw)}
              </div>
            ) : loading ? (
              <div data-slot="prompt-commands-loading" className="p-1">
                {["w-28", "w-36", "w-24"].map((width) => (
                  <div
                    key={width}
                    data-slot="prompt-commands-placeholder"
                    className={cn("flex items-center gap-3 px-2", rowSizes[ownSize])}
                  >
                    <Skeleton className={tileSizes[ownSize]} />
                    <Skeleton className={cn("h-3.5", width)} />
                  </div>
                ))}
              </div>
            ) : (
              empty
            )}
          </ListContext.Provider>
        </PreviewCardContent>
      </PreviewCard>
    </>
  );
}

/** Groups come first: a list of them would fit the other one too, with the groups for items. */
interface PromptCommandsComponent {
  // By the group and not by its items, so that people and files of two forms can stand in one list.
  <Group extends PromptCommandsItemGroup<unknown>>(
    props: Omit<PromptCommandsProps<Group["items"][number]>, "items"> & {
      items: readonly Group[];
    } & RefAttributes<HTMLDivElement>,
  ): ReactElement;
  <Item>(
    props: Omit<PromptCommandsProps<Item>, "items"> & {
      items: readonly Item[];
    } & RefAttributes<HTMLDivElement>,
  ): ReactElement;
}

/**
 * A list over a PromptInput that opens when a word begins with a sign, such as / for commands or @
 * for people. Put it in the PromptInput, one for each sign. The focus stays in the text.
 */
export const PromptCommands = forwardRef(PromptCommandsRoot) as unknown as PromptCommandsComponent;

function useList(part: string): ListState {
  const list = useContext(ListContext);
  if (!list) throw new Error(`Glowyx UI: ${part} must be used inside PromptCommands.`);
  return list;
}

export type PromptCommandsGroupProps = PartProps<"div">;

/** A group with its heading. Only for `renderGroup`: the list draws its groups itself. */
export const PromptCommandsGroup = forwardRef<HTMLElement, PromptCommandsGroupProps>(
  function PromptCommandsGroup({ children, ...props }, ref) {
    const { label } = useContext(GroupContext) ?? {};
    return usePart(
      "div",
      "prompt-commands-group",
      "[&+[data-slot=prompt-commands-group]]:mt-1 [&+[data-slot=prompt-commands-group]]:border-border [&+[data-slot=prompt-commands-group]]:border-t [&+[data-slot=prompt-commands-group]]:pt-1",
      {
        ...props,
        children: (
          <>
            {/* The group has the same name already. */}
            <div
              aria-hidden="true"
              data-slot="prompt-commands-group-label"
              className={cn(popupClasses.groupLabel, "wrap-anywhere")}
            >
              {label}
            </div>
            {children}
          </>
        ),
      },
      ref,
      { role: "group", "aria-label": label },
    );
  },
);

const rowSizes: Record<Size, string> = {
  sm: "min-h-8 text-[0.8125rem]/5",
  md: "min-h-9 text-sm/5",
  lg: "min-h-10 text-base/6",
};
const tileSizes: Record<Size, string> = {
  sm: "size-6 [&>svg]:size-3.5",
  md: "size-7 [&>svg]:size-4",
  lg: "size-8 [&>svg]:size-4.5",
};

/** Where the pointer was last: a list that changes under it moves nothing. */
let lastPoint = "";

export interface PromptCommandsItemOwnProps {
  /** The picture before the name, in a tile, or `null`. Default: the item's `icon`. */
  icon?: ReactNode | undefined;
  /** A line in smaller type below the name, or `null`. Default: the item's `description`. */
  description?: ReactNode | undefined;
  /** Keys that do the same, such as `"mod+k"`: they are only shown. Default: the item's `shortcut`. */
  shortcut?: string | null | undefined;
  /** What stands at the end instead of the keys. */
  children?: ReactNode | undefined;
}
/** Without an `id`: it has one, by which the text box names the row. */
export type PromptCommandsItemProps = PromptCommandsItemOwnProps & Omit<PartProps<"div">, "id">;

/** One row: the item's name with the letters that match, and what else there is to it. */
export const PromptCommandsItem = forwardRef<HTMLElement, PromptCommandsItemProps>(
  function PromptCommandsItem({ icon, description, shortcut, children, ...props }, ref) {
    const { size, query, active, goTo, choose } = useList("PromptCommandsItem");
    const row = useContext(RowContext);
    if (!row)
      throw new Error("Glowyx UI: PromptCommandsItem goes in the function in PromptCommands.");
    const { id, label, disabled } = row;
    const fields = fieldsOf(row.item);
    const picture = icon === undefined ? fields.icon : icon;
    const more = description === undefined ? fields.description : description;
    const keys = shortcut === undefined ? fields.shortcut : shortcut;
    const ranges = useMemo(
      () => (query ? matchScore(label, query)?.ranges : undefined),
      [label, query],
    );
    return usePart(
      "div",
      "prompt-commands-item",
      cn(
        popupClasses.item,
        "cursor-(--glowyx-cursor-action,pointer) gap-3 px-2 py-1 data-disabled:cursor-default pointer-coarse:min-h-11",
        rowSizes[size],
      ),
      {
        ...props,
        children: (
          <>
            {picture != null && (
              <span
                aria-hidden="true"
                data-slot="prompt-commands-item-icon"
                className={cn(
                  "flex shrink-0 items-center justify-center rounded-[calc(var(--radius)*0.5)] border border-border bg-background text-muted-foreground",
                  // Round a face it is a ring.
                  "has-data-[slot=avatar]:rounded-full",
                  tileSizes[size],
                )}
              >
                {picture}
              </span>
            )}
            <span data-slot="prompt-commands-item-text" className="flex min-w-0 flex-1 flex-col">
              <span
                data-slot="prompt-commands-item-name"
                className="font-medium **:data-[slot=match-text-mark]:bg-transparent not-forced-colors:**:data-[slot=match-text-mark]:text-primary"
              >
                <MatchText text={label} ranges={ranges} />
              </span>
              {more != null && (
                <span
                  data-slot="prompt-commands-item-description"
                  className="text-muted-foreground text-xs"
                >
                  {/* Unseen, it keeps the two apart when a screen reader says both. */} {more}
                </span>
              )}
            </span>
            {children ??
              (keys ? (
                <span
                  aria-hidden="true"
                  data-slot="prompt-commands-item-shortcut"
                  className="flex shrink-0 items-center gap-1"
                >
                  {/* Only the browser draws the list, so these are the keys of the reader's own computer. */}
                  {hotkeyParts(keys).map((key) => (
                    <Kbd key={key}>{key}</Kbd>
                  ))}
                </span>
              ) : null)}
          </>
        ),
      },
      ref,
      {
        id,
        role: "option",
        // Safari's VoiceOver says which row is meant only when it is the selected one.
        "aria-selected": active === id,
        "aria-disabled": disabled || undefined,
        "data-highlighted": active === id ? "" : undefined,
        "data-disabled": disabled ? "" : undefined,
        onPointerMove: (event: PointerEvent) => {
          const point = `${event.screenX} ${event.screenY}`;
          if (disabled || event.pointerType === "touch" || point === lastPoint) return;
          lastPoint = point;
          if (active !== id) goTo(row);
        },
        onClick: disabled ? undefined : () => choose(row),
      },
    );
  },
);

export interface PromptCommandsEmptyOwnProps {
  /** What to say, or a function of the query. Default `"No results"`. */
  children?: ReactNode | ((query: string) => ReactNode) | undefined;
}
export type PromptCommandsEmptyProps = PromptCommandsEmptyOwnProps &
  Omit<PartProps<"div">, "children">;

/** For `empty`: what stands in the list when nothing fits. */
export const PromptCommandsEmpty = forwardRef<HTMLElement, PromptCommandsEmptyProps>(
  function PromptCommandsEmpty({ children, ...props }, ref) {
    const { query, words } = useList("PromptCommandsEmpty");
    return usePart(
      "div",
      "prompt-commands-empty",
      "px-3 py-4 text-center text-muted-foreground text-sm wrap-anywhere",
      {
        ...props,
        children: (typeof children === "function" ? children(query) : children) ?? words.results(0),
      },
      ref,
    );
  },
);
