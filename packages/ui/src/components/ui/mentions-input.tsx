"use client";

import { cn } from "cn";
import {
  type ClipboardEvent,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { FieldVariantContext } from "../../hooks/field-variant-provider.js";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncOptions } from "../../hooks/use-async-options.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useSteadyPending } from "../../hooks/use-steady-pending.js";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import { type FieldVariant, fieldVariants } from "../../lib/field-variants.js";
import { MatchText, matchScore, rankItems } from "../../lib/match-score.js";
import {
  findMentionWord,
  type MarkedText,
  type MentionMark,
  type MentionWord,
  moveMarks,
  readMarks,
  sliceMarks,
  writeMarks,
} from "../../lib/mentions-input-text.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { FormValue, type FormValueField } from "./form-value.js";
import type { Mention } from "./mention-text.js";
import { PreviewCard, PreviewCardContent, type PreviewCardContentProps } from "./preview-card.js";
import { Skeleton } from "./skeleton.js";

/** What an item may hold to be drawn, found and stored without more props. It may be of another form too. */
export interface MentionsInputItem {
  /** What the name stands for in your data, such as `"user:12"`. It is stored with the text. */
  id: string;
  label: string;
  /** A line in smaller type below the name. */
  description?: string | undefined;
  /** A picture before the name, 24px in size. */
  icon?: ReactNode | undefined;
  /** Other words that find it. They aren't shown. */
  keywords?: readonly string[] | undefined;
  /** Whether it can't be chosen now. The arrow keys pass it. */
  disabled?: boolean | undefined;
}

/** A sign, and what it offers. */
export interface MentionsInputTrigger<Item = MentionsInputItem> {
  /** The sign that opens the list, such as `"@"`. */
  char: string;
  /** What to choose from. It is searched by name and keywords, the best match first. */
  items?: readonly Item[] | undefined;
  /**
   * Asks a server instead, after a pause in the typing. Its answer is shown as it comes, and kept.
   * Give the signal to `fetch`: it is aborted when nobody waits any more.
   */
  load?:
    | ((request: { query: string; signal: AbortSignal }) => Promise<readonly Item[]>)
    | undefined;
  /**
   * Gives plain text instead of a mention, for a command, an emoji or a variable. An empty text only
   * takes out what was typed.
   */
  insert?: ((item: Item) => string) | undefined;
  /** Called with the item that was chosen, after the text has changed. */
  onItemClick?: ((item: Item) => void) | undefined;
  /** Draws what stands in a row. Default: the icon, the name with the letters that match, and the description. */
  renderItem?: ((item: Item, query: string) => ReactNode) | undefined;
  /** The name of the list for screen readers, such as `"People"`. Default `"Suggestions"`. */
  label?: string | undefined;
  /**
   * Where the sign counts: `"start"` only as the first letter of the text, `"word"` wherever a word
   * begins. Default `"start"` for a slash, else `"word"`.
   */
  at?: "start" | "word" | undefined;
  /** How many letters it takes behind the sign to open the list. Default `0`. */
  minLength?: number | undefined;
  /** The most items to show. Default `50`. */
  limit?: number | undefined;
  /** The name of an item, which is searched, shown and stored. Default: its `label`. */
  itemToStringLabel?: ((item: Item) => string) | undefined;
  /** The id that is stored. Default: its `id`. */
  itemToStringValue?: ((item: Item) => string) | undefined;
}

/** The words that it says itself. */
export interface MentionsInputLabels {
  /** Said when a list opens. `list` is the trigger's `label`. Default `"5 suggestions, use the arrow keys"`. */
  opened: (count: number, list: string) => string;
  /** Said when typing has changed their number. Default `"2 suggestions"`. */
  results: (count: number, list: string) => string;
  /** Said while a server is asked. Default `"Loading"`. */
  loading: string;
  /** Shown and said when nothing fits. Default `"No match"`. */
  empty: string;
  /** Shown and said when `load` fails. Default `"Could not load"`. */
  error: string;
  /** The row below that. Default `"Try again"`. */
  retry: string;
}

export interface MentionsInputDetails {
  /** Who and what is mentioned in the text now, in order. */
  mentions: Mention[];
  /** The text as people see it, for a count of its letters. */
  text: string;
  /** `item-press` when something was chosen from the list. */
  reason: "input-change" | "item-press";
  event: Event;
}

export interface MentionsInputOwnProps<Items extends readonly unknown[] = MentionsInputItem[]> {
  /** The signs, and what each of them offers. */
  triggers: { readonly [Index in keyof Items]: MentionsInputTrigger<Items[Index]> };
  /** The stored text, when you keep it yourself. A mention stands in it as `@[Ada](user:12)`. */
  value?: string | undefined;
  /** The stored text at the start, and after a reset of the form. Default `""`. */
  defaultValue?: string | undefined;
  /** Runs at each change, with the text to store. */
  onValueChange?: ((value: string, details: MentionsInputDetails) => void) | undefined;
  /** Grows with its text, up to `maxRows`. Without it, people can drag its lower edge. Default `true`. */
  autoGrow?: boolean | undefined;
  /** How many lines it shows without text. Default `3`. */
  rows?: number | undefined;
  /** The most lines before it scrolls, while it grows. Default `12`. */
  maxRows?: number | undefined;
  /** The text, the room around it, and the rows of the list. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** The words it says itself, for another language. */
  labels?: Partial<MentionsInputLabels> | undefined;
  /** Classes of the frame. All other props, `ref` too, go to the textarea. */
  className?: string | undefined;
  /** Styles of the frame. */
  style?: CSSProperties | undefined;
}

export type MentionsInputProps<Items extends readonly unknown[] = MentionsInputItem[]> =
  MentionsInputOwnProps<Items> &
    Omit<
      ComponentPropsWithoutRef<"textarea">,
      keyof MentionsInputOwnProps | "children" | "cols" | "wrap"
    >;

const english: MentionsInputLabels = {
  opened: (count, list) => `${english.results(count, list)}, use the arrow keys`,
  results: (count) => (count === 1 ? "1 suggestion" : `${count} suggestions`),
  loading: "Loading",
  empty: "No match",
  error: "Could not load",
  retry: "Try again",
};

/** What a copied text has in the clipboard beside its plain letters. */
const OWN_FORMAT = "text/x-glowyx-mentions";
/** So many texts are remembered with their mentions, for Undo. */
const REMEMBERED = 200;

const closers: Record<string, string> = { "(": ")", "[": "]", "{": "}", "<": ">" };

/** Where a word ends, also when somebody has clicked into the middle of it. */
function endOfWord(text: string, { sign, start, query }: MentionWord): number {
  const typed = start + sign.length + query.length;
  const rest = text.slice(typed);
  // A sign that is a bracket, as in `{customer.name}`: all that stands in it is one word.
  const closing = [...sign].reverse().map((char) => closers[char] ?? "");
  const inside = closing[0] ? rest.split(closing.join(""), 2) : [];
  if (inside.length > 1 && !/[\s([{<]/.test(inside[0] as string)) {
    return typed + (inside[0] as string).length + closing.length;
  }
  return typed + (/^[\p{L}\p{N}\p{M}_-]*/u.exec(rest)?.[0].length ?? 0);
}

const fieldsOf = (item: unknown): Partial<MentionsInputItem> =>
  typeof item === "object" && item !== null ? item : {};

/** Where the pointer was last: a list that changes under it moves nothing. */
let lastPoint = "";

// ---- The list of one sign.

interface Row {
  id: string;
  item: unknown;
  label: string;
  disabled: boolean;
}

interface TypedWord extends MentionWord {
  open: boolean;
  /** Another one each time a list opens or the query changes. */
  turn: number;
}

interface ListProps {
  trigger: MentionsInputTrigger<unknown>;
  /** The last word of this sign. It stays while the list fades out. */
  word: TypedWord | null;
  open: boolean;
  size: FieldSize;
  words: MentionsInputLabels;
  area: RefObject<HTMLTextAreaElement | null>;
  anchor: () => Element | null;
  announce: (message: string) => void;
  choose: (item: unknown) => void;
  /** Stays closed for this word, or with `prose` until there is a letter less behind the sign. */
  giveUp: (prose?: boolean) => void;
  /** Asks the open list first about each key. Returns the way back. */
  takeKeys: (onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void) => () => void;
}

const rowSizes: Record<FieldSize, string> = {
  sm: "min-h-8 text-[0.8125rem]/5",
  md: "min-h-9 text-sm/5",
  lg: "min-h-10 text-base/6",
};

const noItems = async () => ({ items: [] as readonly unknown[] });

function MentionsInputList({
  trigger,
  word,
  open: wanted,
  size,
  words,
  area,
  anchor,
  announce,
  choose,
  giveUp,
  takeKeys,
}: ListProps) {
  const id = useId();
  const {
    items: given,
    load,
    label: list = "Suggestions",
    limit = 50,
    renderItem,
    itemToStringLabel = (item) => String(fieldsOf(item).label ?? item),
  } = trigger;
  const query = word?.query ?? "";
  const turn = word?.turn ?? 0;

  const { items, status, retry, setQuery, onOpenChange } = useAsyncOptions<unknown>({
    load: load ? async ({ query, signal }) => ({ items: await load({ query, signal }) }) : noItems,
  });
  const isRemote = load !== undefined;
  useEffect(() => {
    if (!isRemote) return;
    onOpenChange(wanted);
    if (wanted) setQuery(query);
  }, [isRemote, wanted, query, onOpenChange, setQuery]);

  const failed = isRemote && status === "error";
  const loading = isRemote && status !== "ready" && !failed;
  const found = isRemote
    ? items.slice(0, limit)
    : (rankItems([{ items: given ?? [] }], query, {
        itemToStringLabel,
        itemToKeywords: (item) => fieldsOf(item).keywords ?? [],
        limit,
      })[0]?.items ?? []);
  const rows = failed
    ? [{ id: `${id}-retry`, item: undefined, label: words.retry, disabled: false }]
    : found.map(
        (item, index): Row => ({
          id: `${id}-${index}`,
          item,
          label: itemToStringLabel(item),
          disabled: fieldsOf(item).disabled === true,
        }),
      );
  const usable = rows.filter((row) => !row.disabled);
  const count = failed ? 0 : rows.length;

  // Somebody who writes on after the sign means no name, and Enter is theirs again.
  const isProse = count === 0 && !loading && !failed && /[\s)\]}>]/.test(query);
  const open = wanted && !isProse;
  useEffect(() => {
    if (wanted && isProse) giveUp(true);
  }, [wanted, isProse, giveUp]);

  /** The row that somebody has gone to. It holds until the query changes. */
  const [choice, setChoice] = useState<{ id: string; turn: number } | null>(null);
  const chosen = usable.find((row) => row.id === choice?.id && choice.turn === turn);
  const active = chosen ?? usable[0];
  const goTo = (row: Row) => setChoice({ id: row.id, turn });
  const take = (row: Row) => {
    if (row.disabled) return;
    if (failed) retry();
    else choose(row.item);
  };

  const onKeyDown = useStableCallback((event: KeyboardEvent<HTMLTextAreaElement>) => {
    const { key } = event;
    // Ctrl+Enter may send, and Shift with an arrow marks text.
    if (!open || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    if (key === "Escape") {
      event.preventDefault();
      // Not for the dialog that the field may stand in.
      event.stopPropagation();
      giveUp();
      return;
    }
    if (key === "Enter" || key === "Tab") {
      // The first row still belongs to the query before.
      const waits = loading && !chosen;
      if (waits ? key === "Tab" : !active) return;
      event.preventDefault();
      if (active && !waits) take(active);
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
    const page = event.currentTarget.getRootNode() as Document | ShadowRoot;
    page.getElementById(row.id)?.scrollIntoView?.({ block: "nearest" });
  });
  useIsomorphicLayoutEffect(
    () => (open ? takeKeys(onKeyDown) : undefined),
    [open, takeKeys, onKeyDown],
  );

  // The text box keeps its role: with that of a combobox some screen readers take it for one line.
  const listId = `${id}-list`;
  const shown = open && rows.length > 0;
  const activeId = active?.id;
  useIsomorphicLayoutEffect(() => {
    const box = area.current;
    if (!shown || !box) return;
    const own = {
      "aria-autocomplete": "list",
      "aria-controls": listId,
      ...(activeId && { "aria-activedescendant": activeId }),
    };
    for (const [name, value] of Object.entries(own)) box.setAttribute(name, value);
    return () => {
      for (const name of Object.keys(own)) box.removeAttribute(name);
    };
  }, [shown, listId, activeId, area]);

  const heard = useRef(false);
  const say = useStableCallback(() => {
    if (!open) {
      if (heard.current) announce("");
    } else if (failed) announce(`${words.error}. ${words.retry}`);
    else if (loading) announce(words.loading);
    else if (count === 0) announce(words.empty);
    else announce(words[heard.current ? "results" : "opened"](count, list));
    heard.current = open && (heard.current || !loading);
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: each of them is news
  useEffect(say, [say, open, loading, failed, count]);

  // It would jump over the line and back as its height changes with each letter.
  const popup = useRef<HTMLDivElement>(null);
  const [stays, setStays] = useState<PreviewCardContentProps["side"]>();
  const wasOpen = useRef(false);
  useIsomorphicLayoutEffect(() => {
    // The popup still says where it stood until now.
    if (open) setStays(wasOpen.current ? (popup.current?.dataset.side as typeof stays) : undefined);
    wasOpen.current = open;
  }, [open, loading, count, turn]);

  const busy = useSteadyPending(open && loading, { delay: 150, minimum: 300 });

  const draw = (row: Row) => {
    const { icon, description } = fieldsOf(row.item);
    if (renderItem) return renderItem(row.item, query.trim());
    return (
      <>
        {icon != null && (
          <span
            aria-hidden="true"
            data-slot="mentions-input-item-icon"
            className="flex size-6 shrink-0 items-center justify-center text-muted-foreground [&>svg]:size-4"
          >
            {icon}
          </span>
        )}
        <span data-slot="mentions-input-item-text" className="flex min-w-0 flex-1 flex-col">
          <span
            data-slot="mentions-input-item-name"
            className="font-medium **:data-[slot=match-text-mark]:bg-transparent not-forced-colors:**:data-[slot=match-text-mark]:text-primary"
          >
            <MatchText
              text={row.label}
              ranges={query.trim() ? matchScore(row.label, query)?.ranges : undefined}
            />
          </span>
          {description != null && (
            <span
              data-slot="mentions-input-item-description"
              className="text-muted-foreground text-xs"
            >
              {/* Unseen, it keeps the two apart when a screen reader says both. */} {description}
            </span>
          )}
        </span>
      </>
    );
  };

  return (
    // Not a Popover, which looks after the focus: it stays in the text.
    <PreviewCard open={open}>
      <PreviewCardContent
        ref={popup as RefObject<HTMLDivElement>}
        data-slot="mentions-input-list"
        data-size={size}
        data-loading={busy ? "" : undefined}
        anchor={anchor}
        side={stays ?? "bottom"}
        align="start"
        sideOffset={6}
        collisionPadding={8}
        // The focus stays in the text, and with it the keyboard of a phone.
        onMouseDown={(event) => event.preventDefault()}
        className="w-(--glowyx-mentions-input-list-width,--spacing(72)) overflow-visible p-0 data-loading:text-muted-foreground max-sm:w-[min(calc(100vw-1rem),26rem)]"
      >
        {failed && (
          <p
            data-slot="mentions-input-error"
            className="m-0 px-3 pt-2.5 pb-1 text-destructive text-sm forced-colors:font-semibold"
          >
            {words.error}
          </p>
        )}
        {rows.length > 0 ? (
          <div
            id={listId}
            role="listbox"
            aria-label={list}
            data-slot="mentions-input-options"
            // Browsers let Tab stop at whatever scrolls. While there is a row, Tab chooses it.
            tabIndex={0}
            className="max-h-[min(var(--glowyx-mentions-input-list-height,18rem),var(--available-height))] scroll-py-1 overflow-y-auto overscroll-contain rounded-[inherit] p-1 [scrollbar-color:var(--input)_transparent] focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-inset focus-visible:ring-ring"
          >
            {rows.map((row) => (
              // biome-ignore lint/a11y/useKeyWithClickEvents: the keys go to the text box
              <div
                key={row.id}
                id={row.id}
                role="option"
                tabIndex={-1}
                aria-selected={row.id === activeId}
                aria-disabled={row.disabled || undefined}
                data-slot="mentions-input-item"
                data-highlighted={row.id === activeId ? "" : undefined}
                data-disabled={row.disabled ? "" : undefined}
                className={cn(
                  popupClasses.item,
                  "gap-2.5 px-2 py-1 pointer-coarse:min-h-11",
                  rowSizes[size],
                )}
                onPointerMove={(event: PointerEvent) => {
                  const point = `${event.clientX} ${event.clientY}`;
                  if (point !== lastPoint && row.id !== activeId && !row.disabled) goTo(row);
                  lastPoint = point;
                }}
                onClick={() => take(row)}
              >
                {failed ? row.label : draw(row)}
              </div>
            ))}
          </div>
        ) : loading ? (
          <div data-slot="mentions-input-loading" className="p-1">
            {["w-28", "w-36", "w-24"].map((width) => (
              <div
                key={width}
                data-slot="mentions-input-placeholder"
                className={cn("flex items-center gap-2.5 px-2", rowSizes[size])}
              >
                <Skeleton className="size-6 rounded-full" />
                <Skeleton className={cn("h-3.5", width)} />
              </div>
            ))}
          </div>
        ) : (
          <p
            data-slot="mentions-input-empty"
            className="m-0 px-3 py-2.5 text-muted-foreground text-sm"
          >
            {words.empty}
          </p>
        )}
      </PreviewCardContent>
    </PreviewCard>
  );
}

// ---- The field.

const frameClasses = [
  fieldClasses.box,
  fieldClasses.area,
  fieldClasses.frameStates,
  // The shared states ask for an input, which a textarea isn't.
  "has-[textarea:disabled]:cursor-(--glowyx-cursor-disabled,not-allowed) has-[textarea:disabled]:opacity-50 has-[textarea:disabled]:[--field-edge:transparent]",
  "forced-colors:has-[textarea:disabled]:border-[GrayText] forced-colors:has-[textarea:disabled]:text-[GrayText] forced-colors:has-[textarea:disabled]:opacity-100",
  // The frame scrolls, and not the text box, so that what is painted behind the letters goes along.
  "relative isolate grid cursor-text overflow-y-auto [scrollbar-color:var(--input)_transparent]",
  "[--mentions-pad:calc(var(--mentions-y)*2+2px)]",
  "print:h-auto print:max-h-none",
];

const sizes: Record<FieldSize, { frame: string; letters: string }> = {
  sm: { frame: "[--mentions-y:0.375rem]", letters: "px-2.5 py-1.5" },
  md: { frame: "[--mentions-y:0.5rem]", letters: "px-3 py-2" },
  lg: { frame: "[--mentions-y:0.625rem]", letters: "px-4 py-2.5" },
};

/**
 * What decides where a letter stands. The same for the text box and for what is behind it, also on a
 * page that balances its lines or asks for another drawing of its text: a text box takes over less
 * of that.
 */
const letters = [
  "m-0 border-0 text-start indent-0 normal-case tracking-normal [font:inherit] [tab-size:8] [word-spacing:0] whitespace-pre-wrap wrap-break-word",
  "text-wrap hyphens-manual [text-rendering:auto]",
];

// Only a fill and a line, since the letters over it are the text box's own. A shadow of the same
// colour makes the fill a little wider without moving a letter.
const markClasses = [
  "visible box-decoration-clone rounded-[0.2em] text-transparent",
  "bg-(--mentions-tint) shadow-[0_0_0_2px_var(--mentions-tint)]",
  "[--mentions-tint:color-mix(in_oklab,--theme(--color-primary)_calc(12%+8%*var(--glow-dark,0)),transparent)]",
  "underline decoration-1 decoration-[color-mix(in_oklab,--theme(--color-primary)_55%,transparent)] underline-offset-[3px] [text-decoration-skip-ink:none]",
  // It is all that tells a mention from the same letters typed by hand, so it holds there and on paper.
  "forced-color-adjust-none forced-colors:[--mentions-tint:transparent] forced-colors:decoration-[Highlight] forced-colors:decoration-2 [print-color-adjust:exact]",
];

/**
 * Where a letter is drawn. No browser says that of a text box, so what lies behind it is asked: for
 * the letter itself, since the place before it is on another line in an empty one, or nowhere.
 */
function placeOf(layer: Element, at: number): DOMRect | undefined {
  const walker = layer.ownerDocument.createTreeWalker(layer, NodeFilter.SHOW_TEXT);
  let left = at;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const { length } = node as Text;
    if (left < length) {
      const range = layer.ownerDocument.createRange();
      range.setStart(node, left);
      range.setEnd(node, left + 1);
      return range.getClientRects?.()[0];
    }
    left -= length;
  }
  return undefined;
}

/** Changes a part of the text as if it were typed, so that Undo knows it. */
function typeOver(box: HTMLTextAreaElement, from: number, to: number, text: string) {
  box.focus({ preventScroll: true });
  box.setSelectionRange(from, to);
  if (from === to && !text) return;
  // Out of date by name, and still the only way for a page to do that.
  if (box.ownerDocument.execCommand?.(text ? "insertText" : "delete", false, text)) return;
  box.setRangeText(text, from, to, "end");
  box.dispatchEvent(new Event("input", { bubbles: true }));
}

function MentionsInputRoot(
  {
    triggers,
    value: ownValue,
    defaultValue = "",
    onValueChange,
    autoGrow = true,
    rows = 3,
    maxRows = 12,
    size = "md",
    variant: ownVariant,
    labels,
    className,
    style,
    id: ownId,
    name,
    form,
    required,
    disabled,
    readOnly = false,
    placeholder,
    onChange,
    onKeyDown,
    onSelect,
    onCopy,
    onCut,
    onPaste,
    onFocus,
    onBlur,
    ...props
  }: MentionsInputProps<unknown[]>,
  forwardedRef: ForwardedRef<HTMLTextAreaElement>,
) {
  const inherited = useContext(FieldVariantContext);
  const variant = ownVariant ?? inherited;
  const words = { ...english, ...labels };
  const { announce, region } = useAnnounce();
  const area = useRef<HTMLTextAreaElement | null>(null);
  const ref = useMergedRefs<HTMLTextAreaElement>(area, forwardedRef);
  const frame = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement>(null);
  const caretMark = useRef<HTMLSpanElement>(null);
  const { key, ref: resetRef } = useFormReset<HTMLDivElement>();
  const frameRef = useMergedRefs<HTMLDivElement>(frame, resetRef);

  const [stored, setStored] = useResetValue(key, ownValue, defaultValue);
  const allSigns = triggers.map(({ char }) => char).join("\n");
  const shown = useMemo(() => readMarks(stored, allSigns.split("\n")), [stored, allSigns]);
  const { text, marks } = shown;

  /** The mentions of texts that were there, since Undo and Redo bring back letters only. */
  const remembered = useRef(new Map<string, readonly MentionMark[]>());
  /** What is being put in, for the event that says so. */
  const coming = useRef<{ start: number; piece: MarkedText; isChoice: boolean } | null>(null);
  /** Where the caret belongs when the text isn't the one that was typed. */
  const caret = useRef<number | null>(null);

  const [word, setWord] = useState<TypedWord | null>(null);
  /** What the list stays closed for, and where that stands. */
  const closed = useRef<{ start: number; text: string } | null>(null);

  /** Reads the text box itself, which has the caret. */
  const look = useStableCallback(() => {
    const box = area.current;
    // React hasn't heard of the last letter yet. The effect for the text looks once it has.
    if (!box || box.value !== text) return;
    const { selectionStart: at, selectionEnd: end } = box;
    const { activeElement } = box.getRootNode() as Document | ShadowRoot;
    const isIn = activeElement === box && at === end && !readOnly && !box.disabled;
    if (closed.current && !text.startsWith(closed.current.text, closed.current.start)) {
      closed.current = null;
    }
    const found = isIn
      ? findMentionWord(
          shown,
          at,
          triggers.map(({ char, at = char === "/" ? "start" : "word", minLength = 0 }) => ({
            char,
            at,
            minLength,
          })),
        )
      : null;
    const next = found?.start === closed.current?.start ? null : found;
    setWord((last) => {
      if (!next) return last?.open ? { ...last, open: false } : last;
      const isSame = last?.open && last.start === next.start && last.sign === next.sign;
      if (isSame && last.query === next.query) return last;
      return { ...next, open: true, turn: (last?.turn ?? 0) + 1 };
    });
  });

  /** Goes with the caret, which the browser does before the field has grown by a new line. */
  const follow = useStableCallback(() => {
    const box = area.current;
    const around = frame.current;
    if (!box || !around || !layer.current || !box.matches(":focus")) return;
    const at = box.selectionDirection === "backward" ? box.selectionStart : box.selectionEnd;
    const place = placeOf(layer.current, at);
    if (!place) return;
    const { top, bottom } = around.getBoundingClientRect();
    // So much that the first and the last line come with the room around the text.
    const room = Math.min(place.height * 0.75, (bottom - top - place.height) / 2);
    if (place.bottom > bottom - room) around.scrollTop += place.bottom - bottom + room;
    else if (place.top < top + room) around.scrollTop += place.top - top - room;
  });

  useIsomorphicLayoutEffect(() => {
    const { current: all } = remembered;
    all.delete(text);
    all.set(text, marks);
    if (all.size > REMEMBERED) all.delete(all.keys().next().value as string);
    if (caret.current !== null) area.current?.setSelectionRange(caret.current, caret.current);
    caret.current = null;
    follow();
    look();
  }, [shown, follow, look]);
  useEffect(() => {
    const page = area.current?.ownerDocument;
    page?.addEventListener("selectionchange", look);
    return () => page?.removeEventListener("selectionchange", look);
  }, [look]);

  const change = (box: HTMLTextAreaElement, event: Event) => {
    const signs = allSigns.split("\n");
    const next = box.value;
    const { current: put } = coming;
    coming.current = null;
    const isBack = /^history/.test((event as InputEvent).inputType ?? "");
    let after: readonly MentionMark[] =
      (isBack && remembered.current.get(next)) || moveMarks(shown, next, box.selectionEnd);
    // Not when a `maxLength` has cut it.
    if (put && next.startsWith(put.piece.text, put.start)) {
      const added = put.piece.marks.map((mark) => ({
        ...mark,
        start: mark.start + put.start,
        end: mark.end + put.start,
      }));
      after = [
        ...after.filter(({ end }) => end <= put.start),
        ...added,
        ...after.filter(({ start }) => start >= put.start + put.piece.text.length),
      ];
    }
    const typed = { text: next, marks: after };
    const wanted = writeMarks(typed);
    const read = readMarks(wanted, signs);
    // Somebody has typed or dropped a mention as it is stored.
    if (read.text !== next) {
      const before = writeMarks(sliceMarks(typed, 0, box.selectionEnd));
      caret.current = readMarks(before, signs).text.length;
    }
    setStored(wanted);
    onValueChange?.(wanted, {
      mentions: read.marks.map(({ trigger, id, label }) => ({ trigger, id, label })),
      text: read.text,
      reason: put?.isChoice ? "item-press" : "input-change",
      event,
    });
  };

  const put = (piece: MarkedText, from: number, to: number, isChoice = false) => {
    const box = area.current;
    if (!box) return;
    coming.current = { start: from, piece, isChoice };
    typeOver(box, from, to, piece.text);
    coming.current = null;
  };

  const giveUp = useStableCallback((prose = false) => {
    if (!word) return;
    closed.current = { start: word.start, text: word.sign + (prose ? word.query : "") };
    setWord({ ...word, open: false });
  });

  const choose = (trigger: MentionsInputTrigger<unknown>, item: unknown) => {
    const box = area.current;
    if (!word?.open || !box) return;
    const end = endOfWord(text, word);
    const {
      insert,
      onItemClick,
      itemToStringLabel = (item) => String(fieldsOf(item).label ?? item),
      itemToStringValue = (item) => String(fieldsOf(item).id ?? item),
    } = trigger;
    const label = itemToStringLabel(item);
    const mark = { trigger: word.sign, id: itemToStringValue(item), label, start: 0 };
    const name = insert ? insert(item) : `${word.sign}${label || mark.id}`;
    const needsNoSpace = /\s$|^$/.test(name) || /^[\s.,;:!?)\]}»”’"']/.test(text.slice(end));
    closed.current = name ? { start: word.start, text: name } : null;
    setWord({ ...word, open: false });
    put(
      {
        text: needsNoSpace ? name : `${name} `,
        marks: insert ? [] : [{ ...mark, end: name.length }],
      },
      word.start,
      end,
      true,
    );
    onItemClick?.(item);
  };

  /** Which mention a key would eat into: the one right before the caret, or right after it. */
  const beside = (box: HTMLTextAreaElement, isBack: boolean) => {
    if (readOnly || box.selectionStart !== box.selectionEnd) return undefined;
    const { selectionStart: at } = box;
    return marks.find(({ start, end }) => (isBack ? end : start) === at);
  };

  const keys = useRef<((event: KeyboardEvent<HTMLTextAreaElement>) => void) | null>(null);
  const takeKeys = useCallback<ListProps["takeKeys"]>((onKeyDown) => {
    keys.current = onKeyDown;
    return () => {
      keys.current = null;
    };
  }, []);
  /** The key that chose, while it is held: its repeats would make lines, or leave the field. */
  const held = useRef<string | null>(null);
  /** Whether the focus has only just come. Tab then goes on, and changes nothing on its way. */
  const passes = useRef(false);
  const handleKey = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    const { key, currentTarget: box } = event;
    if (event.repeat && held.current === key) {
      event.preventDefault();
      return;
    }
    held.current = null;
    const isOnItsWay = key === "Tab" && passes.current;
    passes.current &&= key === "Shift";
    if (!isOnItsWay && !event.nativeEvent.isComposing && event.keyCode !== 229) {
      keys.current?.(event);
      // It was meant for the list.
      if (event.defaultPrevented) {
        if (key === "Enter" || key === "Tab") held.current = key;
        return;
      }
    }
    onKeyDown?.(event);
    if (event.defaultPrevented || event.metaKey || event.shiftKey) return;
    if (key !== "Backspace" && key !== "Delete") return;
    // The browser then takes out the whole of it, and Undo brings it back.
    const mark = beside(box, key === "Backspace");
    if (mark) box.setSelectionRange(mark.start, mark.end);
  };

  // The keyboard of a phone sends no key. React has no event for this one.
  const onBeforeInput = useStableCallback((event: InputEvent) => {
    const isBack = event.inputType === "deleteContentBackward";
    const box = area.current;
    if (!box || !event.cancelable || !(isBack || event.inputType === "deleteContentForward"))
      return;
    const mark = beside(box, isBack);
    if (!mark) return;
    event.preventDefault();
    put({ text: "", marks: [] }, mark.start, mark.end);
  });
  useEffect(() => {
    const box = area.current;
    box?.addEventListener("beforeinput", onBeforeInput as (event: Event) => void);
    return () => box?.removeEventListener("beforeinput", onBeforeInput as (event: Event) => void);
  }, [onBeforeInput]);

  const copy = (event: ClipboardEvent<HTMLTextAreaElement>, isCut: boolean) => {
    const { selectionStart: from, selectionEnd: to } = event.currentTarget;
    const piece = sliceMarks(shown, from, to);
    if (event.defaultPrevented || piece.marks.length === 0) return;
    event.preventDefault();
    // Elsewhere it is the plain name, and here or in another such field a mention again.
    event.clipboardData.setData("text/plain", piece.text);
    event.clipboardData.setData(OWN_FORMAT, writeMarks(piece));
    if (isCut && !readOnly) put({ text: "", marks: [] }, from, to);
  };
  const paste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const { clipboardData: data, currentTarget: box } = event;
    if (event.defaultPrevented || readOnly) return;
    const own = data.getData(OWN_FORMAT) || data.getData("text/plain");
    const piece = readMarks(own, allSigns.split("\n"));
    if (piece.marks.length === 0) return;
    event.preventDefault();
    put(piece, box.selectionStart, box.selectionEnd);
  };

  /** The letters again, unseen, with the mentions painted and a place for the list to stand at. */
  const painted = () => {
    const pieces: ReactNode[] = [];
    let at = 0;
    const plainTo = (end: number) => {
      const from = at;
      if (word && word.start >= from && word.start <= end && !pieces.includes(place)) {
        pieces.push(
          <Fragment key={`${from} before`}>{text.slice(from, word.start)}</Fragment>,
          place,
          <Fragment key={`${from} after`}>{text.slice(word.start, end)}</Fragment>,
        );
      } else pieces.push(<Fragment key={from}>{text.slice(from, end)}</Fragment>);
      at = end;
    };
    const place = <span key="place" ref={caretMark} data-slot="mentions-input-place" />;
    for (const mark of marks) {
      plainTo(mark.start);
      pieces.push(
        <span
          key={`mention ${mark.start}`}
          data-slot="mentions-input-mention"
          data-trigger={mark.trigger}
          className={cn(markClasses)}
        >
          {text.slice(mark.start, mark.end)}
        </span>,
      );
      at = mark.end;
    }
    plainTo(text.length);
    return pieces;
  };

  const draw = (field: FormValueField) => (
    <div
      ref={frameRef}
      data-slot="mentions-input"
      data-size={size}
      data-variant={variant}
      data-disabled={field.disabled ? "" : undefined}
      data-readonly={readOnly ? "" : undefined}
      className={cn(
        frameClasses,
        fieldClasses.text[size],
        fieldVariants[variant],
        sizes[size].frame,
        autoGrow
          ? "max-h-[calc(var(--mentions-max)*1lh+var(--mentions-pad))] min-h-[calc(var(--mentions-min)*1lh+var(--mentions-pad))]"
          : "h-[calc(var(--mentions-min)*1lh+var(--mentions-pad))] min-h-[calc(1lh+var(--mentions-pad))] resize-y",
        className,
      )}
      style={
        {
          "--mentions-min": Math.max(1, rows),
          "--mentions-max": Math.max(1, rows, maxRows),
          ...style,
        } as CSSProperties
      }
    >
      <div data-slot="mentions-input-inner" className="relative min-w-0">
        <div
          ref={layer}
          aria-hidden="true"
          dir={props.dir}
          lang={props.lang}
          data-slot="mentions-input-layer"
          className={cn(
            // As browsers do with a text box: with `auto`, each line has a direction of its own.
            "pointer-events-none invisible select-none [&[dir=auto]]:[unicode-bidi:plaintext]",
            letters,
            sizes[size].letters,
            // iPhones and iPads have 3px more at the sides of a text box, which can't be taken away.
            "supports-[-webkit-touch-callout:none]:border-x-[3px] supports-[-webkit-touch-callout:none]:border-transparent",
          )}
        >
          {text ? painted() : placeholder}
          {/* A letter for the caret at the end, and the height of a line with nothing in it yet. */}
          {"\u200b"}
        </div>
        <textarea
          {...props}
          ref={ref}
          id={ownId ?? field.id}
          data-slot="mentions-input-text"
          aria-labelledby={props["aria-labelledby"] ?? field["aria-labelledby"]}
          aria-describedby={
            [props["aria-describedby"], field["aria-describedby"]].filter(Boolean).join(" ") ||
            undefined
          }
          aria-invalid={props["aria-invalid"] ?? field["aria-invalid"]}
          aria-required={field["aria-required"]}
          disabled={field.disabled}
          readOnly={readOnly}
          placeholder={placeholder}
          value={text}
          className={cn(
            "absolute inset-0 block size-full resize-none overflow-hidden rounded-none bg-transparent text-inherit outline-none disabled:cursor-(--glowyx-cursor-disabled,not-allowed) forced-colors:disabled:text-[GrayText]",
            fieldClasses.typing,
            letters,
            sizes[size].letters,
          )}
          onChange={(event) => {
            change(event.currentTarget, event.nativeEvent);
            onChange?.(event);
          }}
          onKeyDown={handleKey}
          onSelect={(event) => {
            onSelect?.(event);
            follow();
            look();
          }}
          onCopy={(event) => {
            onCopy?.(event);
            copy(event, false);
          }}
          onCut={(event) => {
            onCut?.(event);
            copy(event, true);
          }}
          onPaste={(event) => {
            onPaste?.(event);
            paste(event);
          }}
          onFocus={(event) => {
            onFocus?.(event);
            field.onFocus(event);
            passes.current = true;
            look();
          }}
          onBlur={(event) => {
            onBlur?.(event);
            field.onBlur(event);
            setWord((last) => (last?.open ? { ...last, open: false } : last));
          }}
        />
      </div>
      {region}
      {triggers.map((trigger) => {
        const isMine = word?.sign === trigger.char;
        return (
          <MentionsInputList
            key={trigger.char}
            trigger={trigger}
            word={isMine ? word : null}
            open={isMine && word.open}
            size={size}
            words={words}
            area={area}
            anchor={() => caretMark.current}
            announce={announce}
            choose={(item) => choose(trigger, item)}
            giveUp={giveUp}
            takeKeys={takeKeys}
          />
        );
      })}
    </div>
  );

  return (
    <FormValue
      value={stored}
      name={name}
      form={form}
      required={required}
      disabled={disabled}
      readOnly={readOnly}
      focusRef={area}
    >
      {draw}
    </FormValue>
  );
}

/** By the kinds of items, so that people and topics of two forms can stand in one field. */
type MentionsInputComponent = <const Items extends readonly unknown[]>(
  props: MentionsInputProps<Items> & RefAttributes<HTMLTextAreaElement>,
) => ReactElement;

/**
 * A text box that offers people, topics or commands as somebody types a sign such as @. It is a real
 * textarea, so undo, spelling, dictation and the keyboard of a phone work as everywhere. What it
 * gives is plain text, in which a mention is written as `@[Ada](user:12)`: `MentionText` shows it.
 */
export const MentionsInput = forwardRef(MentionsInputRoot) as unknown as MentionsInputComponent;
