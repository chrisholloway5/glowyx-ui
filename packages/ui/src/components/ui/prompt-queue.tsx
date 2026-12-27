"use client";

import { cn } from "cn";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronDownIcon,
  CornerDownRightIcon,
  EllipsisIcon,
  type LucideIcon,
  PaperclipIcon,
  PencilIcon,
  SendHorizontalIcon,
  TriangleAlertIcon,
  XIcon,
} from "lucide-react";
import {
  type FocusEvent,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type RefAttributes,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { moveItem, useDragOrder } from "../../hooks/use-drag-order.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { Button } from "./button.js";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.js";
import { IconButton } from "./icon-button.js";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "./menu.js";

type Size = "sm" | "md";

/** A prompt that waits. Your own may have more fields: the queue hands them back as they are. */
export interface PromptQueueEntry {
  id: string;
  text: string;
  /** How many files go with it. */
  attachments?: number | undefined;
}

export interface PromptQueueChangeDetails {
  /** What somebody did. `"undo"` brings back what `"remove"` took. */
  reason: "move" | "remove" | "undo" | "edit" | "send-now";
}

/** Every word the queue writes or says. */
export interface PromptQueueLabels {
  /** The line that folds the list. Default `"3 up next"`. */
  count: (count: number) => string;
  /** Default `"Paused"`. */
  paused: string;
  /** Said when the queue stops. Default `"The queue is paused"`. */
  pausedMessage: string;
  /** Default `"Resume"`. */
  resume: string;
  /** Default `"Move up"`. */
  moveUp: string;
  /** Default `"Move down"`. */
  moveDown: string;
  /** Default `"Edit"`. */
  edit: string;
  /** Default `"Send now"`. */
  sendNow: string;
  /** Default `"Remove"`. */
  remove: string;
  /** The button of the menu that holds all of these in a narrow place. Default `"More"`. */
  more: string;
  /** The word in the place of a prompt that was removed. Default `"Removed"`. */
  removed: string;
  /** Default `"Undo"`. */
  undo: string;
  /** Names a button, from its word and the first words of the prompt. Default `"Edit: Add a test for the…"`. */
  action: (action: string, prompt: string) => string;
  /** The number of files, for screen readers. Default `"2 files"`. */
  attachments: (count: number) => string;
  /** Said after a move. */
  movedMessage: (move: { prompt: string; position: number; count: number }) => string;
  /** Said after a removal. */
  removedMessage: (prompt: string) => string;
}

const defaultLabels: PromptQueueLabels = {
  count: (count) => `${count} up next`,
  paused: "Paused",
  pausedMessage: "The queue is paused",
  resume: "Resume",
  moveUp: "Move up",
  moveDown: "Move down",
  edit: "Edit",
  sendNow: "Send now",
  remove: "Remove",
  more: "More",
  removed: "Removed",
  undo: "Undo",
  action: (action, prompt) => `${action}: ${prompt}`,
  attachments: (count) => (count === 1 ? "1 file" : `${count} files`),
  movedMessage: ({ prompt, position, count }) =>
    `${prompt}, moved to position ${position} of ${count}`,
  removedMessage: (prompt) => `Removed: ${prompt}`,
};

const wordsOf = (labels: Partial<PromptQueueLabels> | undefined): PromptQueueLabels => ({
  ...defaultLabels,
  ...labels,
});

const NAME_LENGTH = 40;

/** The first words of a prompt, by which its buttons are told apart. */
function firstWords(
  { text, attachments = 0 }: Omit<PromptQueueEntry, "id">,
  words: PromptQueueLabels,
) {
  const line = text.replace(/\s+/g, " ").trim();
  if (!line && attachments > 0) return words.attachments(attachments);
  const letters = Array.from(line);
  if (letters.length <= NAME_LENGTH) return line;
  const cut = letters.slice(0, NAME_LENGTH).join("");
  // Some languages have no spaces, and some words no end.
  const space = cut.lastIndexOf(" ");
  return `${space > NAME_LENGTH / 2 ? cut.slice(0, space) : cut}…`;
}

const rowClasses = {
  base: "group/prompt-queue-item @container/prompt-queue-item relative min-w-0 rounded-md",
  size: { sm: "h-7 text-xs", md: "h-8 text-[0.8125rem]" },
};

export interface PromptQueueItemOwnProps {
  /** The prompt. It is cut to one line. */
  text: string;
  /** How many files go with it. Default `0`. */
  attachments?: number | undefined;
  /** The height and the text: 28 or 32px. Default `"md"`. */
  size?: Size | undefined;
  /** Whether it is the first of its list, and can't move up. Default `false`. */
  first?: boolean | undefined;
  /** Whether it is the last of its list, and can't move down. Default `false`. */
  last?: boolean | undefined;
  /** Each of these brings its button. */
  onMoveUp?: (() => void) | undefined;
  onMoveDown?: (() => void) | undefined;
  onEdit?: (() => void) | undefined;
  onSendNow?: (() => void) | undefined;
  onRemove?: (() => void) | undefined;
  /** The words, for another language. */
  labels?: Partial<PromptQueueLabels> | undefined;
}

export type PromptQueueItemProps = Omit<
  PartProps<"li">,
  keyof PromptQueueItemOwnProps | "children"
> &
  PromptQueueItemOwnProps;

interface Action {
  key: string;
  word: string;
  Icon: LucideIcon;
  run: () => void;
  disabled?: boolean | undefined;
}

/** One prompt that waits, for a list of your own: an `li` that belongs in an `ol`. */
export const PromptQueueItem = forwardRef<HTMLElement, PromptQueueItemProps>(
  function PromptQueueItem(
    {
      text,
      attachments = 0,
      size = "md",
      first = false,
      last = false,
      onMoveUp,
      onMoveDown,
      onEdit,
      onSendNow,
      onRemove,
      labels,
      ...props
    },
    ref,
  ) {
    const words = wordsOf(labels);
    const name = firstWords({ text, attachments }, words);
    const actions: Action[] = [];
    const add = (
      key: string,
      word: string,
      Icon: LucideIcon,
      run: (() => void) | undefined,
      disabled?: boolean,
    ) => run && actions.push({ key, word, Icon, run, disabled });
    add("move-up", words.moveUp, ArrowUpIcon, onMoveUp, first);
    add("move-down", words.moveDown, ArrowDownIcon, onMoveDown, last);
    add("edit", words.edit, PencilIcon, onEdit);
    add("send-now", words.sendNow, SendHorizontalIcon, onSendNow);
    add("remove", words.remove, XIcon, onRemove);

    return usePart(
      "li",
      "prompt-queue-item",
      cn(
        rowClasses.base,
        rowClasses.size[size],
        "data-dragging:z-1 data-dragging:cursor-grabbing data-dragging:bg-card data-dragging:shadow-md",
      ),
      {
        ...props,
        children: (
          <div
            data-slot="prompt-queue-item-row"
            className="flex h-full items-center gap-2 ps-2 pe-1"
          >
            <CornerDownRightIcon
              aria-hidden="true"
              data-slot="prompt-queue-item-icon"
              className="size-3.5 shrink-0 text-muted-foreground rtl:-scale-x-100"
            />
            <span
              data-slot="prompt-queue-item-line"
              className="flex min-w-0 flex-1 items-center gap-2"
            >
              <span
                data-slot="prompt-queue-item-text"
                // Each prompt goes the way of its own language, from the side the list begins on.
                className="min-w-0 truncate [unicode-bidi:plaintext]"
              >
                {text}
              </span>
              {attachments > 0 && (
                <span
                  data-slot="prompt-queue-item-attachments"
                  className="relative flex shrink-0 items-center gap-1 text-muted-foreground text-xs tabular-nums"
                >
                  <PaperclipIcon
                    aria-hidden="true"
                    data-slot="prompt-queue-item-icon"
                    className="size-3"
                  />
                  <span aria-hidden="true">{attachments}</span>
                  <span data-slot="prompt-queue-item-attachments-label" className="sr-only">
                    {words.attachments(attachments)}
                  </span>
                </span>
              )}
            </span>
            {actions.length > 0 && (
              <>
                <span
                  data-slot="prompt-queue-item-actions"
                  className={cn(
                    "hidden shrink-0 items-center gap-0.5 @md/prompt-queue-item:flex",
                    "opacity-0 transition-opacity duration-150 motion-reduce:transition-none",
                    "group-focus-within/prompt-queue-item:opacity-100 group-hover/prompt-queue-item:opacity-100 [@media(hover:none)]:opacity-100",
                  )}
                >
                  {actions.map(({ key, word, Icon, run, disabled }) => (
                    <IconButton
                      key={key}
                      data-slot={`prompt-queue-item-${key}`}
                      size="xs"
                      label={words.action(word, name)}
                      disabled={disabled}
                      // The one that was pressed until the prompt was at the top keeps the focus.
                      focusableWhenDisabled
                      onClick={run}
                    >
                      <Icon />
                    </IconButton>
                  ))}
                </span>
                <RowMenu label={words.action(words.more, name)} actions={actions} />
              </>
            )}
          </div>
        ),
      },
      ref,
      { "data-size": size },
    );
  },
);

/** The same actions in one menu, where a row has no room for them. */
function RowMenu({ label, actions }: { label: string; actions: readonly Action[] }) {
  const popup = useRef<HTMLDivElement>(null);
  return (
    <Menu>
      <MenuTrigger
        render={
          <IconButton
            data-slot="prompt-queue-item-more"
            size="xs"
            label={label}
            className="@md/prompt-queue-item:hidden"
          >
            <EllipsisIcon />
          </IconButton>
        }
      />
      <MenuContent
        ref={popup}
        align="end"
        // Edit has given the focus to the prompt already, and the menu mustn't take it back.
        finalFocus={() => {
          const active = popup.current?.ownerDocument.activeElement;
          return !active || active.matches("body") || popup.current?.contains(active) === true;
        }}
      >
        {actions.map(({ key, word, Icon, run, disabled }) => (
          <MenuItem key={key} disabled={disabled} onClick={run}>
            <Icon aria-hidden="true" />
            {word}
          </MenuItem>
        ))}
      </MenuContent>
    </Menu>
  );
}

export interface PromptQueueOwnProps<Item extends PromptQueueEntry = PromptQueueEntry> {
  /** The prompts that wait, the next one first. Without any, nothing is drawn. */
  items: readonly Item[];
  /** Called with the new list when a prompt is moved, removed, brought back, edited or sent now. */
  onItemsChange?: ((items: Item[], details: PromptQueueChangeDetails) => void) | undefined;
  /**
   * Called to put a prompt into the box. Return what stood in the box until then: it takes the
   * prompt's place in the queue. When that is nothing, the prompt leaves the queue.
   */
  onEdit?:
    | ((item: Item) => string | (Partial<Item> & { text: string }) | null | undefined)
    | ((item: Item) => void)
    | undefined;
  /** Called to stop the present answer and send a prompt at once. It leaves the queue by itself. */
  onSendNow?: ((item: Item) => void) | undefined;
  /** Says that the queue waits for people, as after an error or a Stop. Sending nothing is your part. Default `false`. */
  paused?: boolean | undefined;
  /** Called by the button Resume, which is there while the queue is `paused`. */
  onResume?: (() => void) | undefined;
  /** Whether two prompts and more are listed. One is always there to see. */
  open?: boolean | undefined;
  /** Default `true`. */
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** The height of the lines and the corners, as those of a PromptInput: `"sm"` or `"md"`. Default `"md"`. */
  size?: Size | undefined;
  /** The name of the list, for screen readers. Default `"Up next"`. */
  label?: string | undefined;
  /** How long a removal can be undone, in milliseconds. Default `5000`. */
  undoTimeout?: number | undefined;
  /**
   * What gets the focus after Edit, and when the last prompt leaves. Default the text of the
   * PromptInput that stands beside the queue.
   */
  promptRef?: RefObject<HTMLElement | null> | undefined;
  /** The other words, for another language. */
  labels?: Partial<PromptQueueLabels> | undefined;
}

export type PromptQueueProps<Item extends PromptQueueEntry = PromptQueueEntry> = Omit<
  PartProps<"div">,
  keyof PromptQueueOwnProps | "children"
> &
  PromptQueueOwnProps<Item>;

/** A prompt that was removed, and what stood before it. */
interface Removed {
  item: PromptQueueEntry;
  before: readonly string[];
}

interface Row {
  item: PromptQueueEntry;
  removed: boolean;
}

/** The prompts, and those just removed in the places they had. */
function rowsOf(items: readonly PromptQueueEntry[], gone: readonly Removed[]): Row[] {
  const rows: Row[] = items.map((item) => ({ item, removed: false }));
  for (const { item, before } of gone) {
    // The owner may have kept it, or brought it back.
    if (rows.some((row) => row.item.id === item.id)) continue;
    let at = rows.length;
    while (at > 0 && !before.includes(rows[at - 1]?.item.id ?? "")) at -= 1;
    rows.splice(at, 0, { item, removed: true });
  }
  return rows;
}

/** Where the focus is: in which row, and on which of its buttons. */
interface Held {
  id: string;
  index: number;
  slot: string | undefined;
}

const LIST = "list";
const slotOf = (key: string) => `prompt-queue-item-${key}`;

/** Gives the focus to a button of a row: the same one as before if it is there and can be seen. */
function focusRow(row: Element | undefined, slot: string | undefined): boolean {
  if (!row) return false;
  const rank = ({ dataset }: HTMLElement) =>
    dataset.slot === slot ? 0 : dataset.slot === slotOf("remove") ? 1 : 2;
  const buttons = [...row.querySelectorAll("button")].sort((a, b) => rank(a) - rank(b));
  return buttons.some((button) => {
    // One that isn't shown doesn't take it.
    button.focus();
    return button.matches(":focus");
  });
}

/**
 * Prompts that were written while the assistant is busy, in a strip above the PromptInput: people see
 * what waits, and change its order, its words, or send it now. It keeps and sends nothing itself.
 */
export const PromptQueue = forwardRef<HTMLElement, PromptQueueProps>(function PromptQueue(
  {
    items,
    onItemsChange,
    onEdit,
    onSendNow,
    paused = false,
    onResume,
    open: openProp,
    defaultOpen = true,
    onOpenChange,
    size = "md",
    label = "Up next",
    undoTimeout = 5000,
    promptRef,
    labels,
    ...props
  },
  forwardedRef,
) {
  const words = wordsOf(labels);
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onValueChange: onOpenChange,
    name: "open",
  });
  const [gone, setGone] = useState<readonly Removed[]>([]);
  const rows = rowsOf(items, gone);
  const many = rows.length > 1;

  const root = useRef<HTMLElement | null>(null);
  const list = useRef<HTMLOListElement | null>(null);
  const { announce, region } = useAnnounce();

  const change = (next: PromptQueueEntry[], reason: PromptQueueChangeDetails["reason"]) =>
    onItemsChange?.(next, { reason });
  const without = (item: PromptQueueEntry) => items.filter(({ id }) => id !== item.id);

  const order = useDragOrder({
    groups: [{ id: LIST, items: items.map(({ id }) => id) }],
    grab: "item",
    disabled: !onItemsChange || items.length < 2,
    onMove: ({ from, to }) => {
      glided.current = true;
      change(moveItem(items, from.index, to.index), "move");
    },
    itemLabel: (id) => {
      const item = items.find((item) => item.id === id);
      return item ? firstWords(item, words) : "";
    },
    labels: {
      moved: ({ item, position, count }) => words.movedMessage({ prompt: item, position, count }),
    },
  });
  const listRef = useMergedRefs<HTMLOListElement>(list, order.groupProps(LIST).ref);

  // ---- The focus stays with the prompt, or goes on to the next one, and never back to the top of the page.

  const held = useRef<Held | null>(null);
  /** What is around the queue, for when the queue itself has gone. */
  const around = useRef<HTMLElement | null>(null);
  const focusPrompt = () => {
    const near = (root.current?.parentElement ?? around.current)?.querySelector<HTMLElement>(
      "[data-slot=prompt-input-textarea]",
    );
    (promptRef?.current ?? near)?.focus();
  };
  const hold = (id: string, slot: string | undefined) => {
    around.current = root.current?.parentElement ?? null;
    held.current = { id, index: rows.findIndex(({ item }) => item.id === id), slot };
  };
  const keepFocus = useStableCallback(() => {
    const last = held.current;
    if (!last) return;
    const { activeElement, body } = (root.current ?? around.current)?.ownerDocument ?? {};
    // A button of the row that stays has it still, or a menu that is about to close.
    if (activeElement && activeElement !== body) return;
    const same = rows.findIndex(({ item }) => item.id === last.id);
    const at = same >= 0 ? same : Math.min(last.index, rows.length - 1);
    if (!focusRow(list.current?.children[at], last.slot)) focusPrompt();
  });
  // Also when the owner sends the first prompt while somebody has its button under the finger.
  useIsomorphicLayoutEffect(() => keepFocus());

  /** Whether the last press came from a pointer: a click leaves the focus on Undo, too. */
  const pressed = useRef(false);

  // ---- What the buttons do.

  const remove = (item: PromptQueueEntry) => {
    const at = rows.findIndex((row) => row.item.id === item.id);
    const before = rows.slice(0, at).map((row) => row.item.id);
    hold(item.id, slotOf("remove"));
    setGone([...gone.filter((one) => one.item.id !== item.id), { item, before }]);
    change(without(item), "remove");
    announce(words.removedMessage(firstWords(item, words)));
  };
  const forget = useStableCallback((id: string) =>
    setGone((all) => all.filter(({ item }) => item.id !== id)),
  );
  // One that the owner keeps wasn't removed. When it goes later it was sent, and mustn't be offered again.
  const kept = gone.find(({ item }) => items.some(({ id }) => id === item.id))?.item.id;
  useEffect(() => {
    if (kept === undefined) return;
    const timer = setTimeout(() => forget(kept), undoTimeout);
    return () => clearTimeout(timer);
  }, [kept, undoTimeout, forget]);
  const undo = (item: PromptQueueEntry) => {
    const at = rows.findIndex((row) => row.item.id === item.id);
    const next = [...items];
    next.splice(rows.slice(0, at).filter((row) => !row.removed).length, 0, item);
    hold(item.id, slotOf("remove"));
    announce("");
    forget(item.id);
    change(next, "undo");
  };
  const edit = (item: PromptQueueEntry) => {
    const was = onEdit?.(item);
    const left = typeof was === "string" ? { text: was } : was;
    const keeps = left && (left.text.trim() !== "" || (left.attachments ?? 0) > 0);
    change(
      keeps
        ? items.map((one) => (one.id === item.id ? { ...left, id: item.id } : one))
        : without(item),
      "edit",
    );
    held.current = null;
    // At once: a phone brings its keyboard only in the press itself.
    focusPrompt();
  };
  const sendNow = (item: PromptQueueEntry) => {
    hold(item.id, slotOf("send-now"));
    onSendNow?.(item);
    change(without(item), "send-now");
  };
  /** `moves` has only those that are possible, and none for a list that can't change. */
  const move = (item: PromptQueueEntry, way: "back" | "forward") => {
    hold(item.id, slotOf(way === "back" ? "move-up" : "move-down"));
    order
      .moves(item.id)
      .find(({ key }) => key === way)
      ?.run();
  };

  const wasPaused = useRef(paused);
  useEffect(() => {
    if (paused && !wasPaused.current && items.length > 0) announce(words.pausedMessage);
    wasPaused.current = paused;
  });

  // ---- When the first one is sent, the others come up.

  const reduced = useReducedMotion();
  /** Set when useDragOrder shows the change itself. */
  const glided = useRef(false);
  const places = useRef<{ top: number; rows: Map<string, number> } | null>(null);
  useIsomorphicLayoutEffect(() => {
    const before = places.current;
    const skip = glided.current || reduced;
    glided.current = false;
    places.current = null;
    if (!list.current) return;
    const { top } = list.current.getBoundingClientRect();
    const now = new Map<string, number>();
    [...list.current.children].forEach((element, index) => {
      const id = rows[index]?.item.id ?? "";
      const at = (element as HTMLElement).offsetTop;
      now.set(id, at);
      const by = (before?.rows.get(id) ?? at) - at;
      // Above a prompt at the foot of the page the list shrinks from its top, and the rows stay put.
      if (skip || by <= 0 || Math.abs(top - (before?.top ?? 0)) > 1) return;
      element.animate?.([{ transform: `translateY(${by}px)` }, { transform: "none" }], {
        duration: 150,
        easing: "cubic-bezier(0, 0, 0.2, 1)",
      });
    });
    places.current = { top, rows: now };
  });

  const ref = useMergedRefs<HTMLElement>(root, forwardedRef);
  const strip = usePart(
    "div",
    "prompt-queue",
    cn(
      "relative mx-2 -mb-3 min-w-0 border border-border border-b-0 bg-muted px-1 pt-1 pb-4 text-foreground",
      size === "sm"
        ? "rounded-t-(--glowyx-prompt-queue-radius,--theme(--radius-lg))"
        : "rounded-t-(--glowyx-prompt-queue-radius,--theme(--radius-xl))",
    ),
    {
      ...props,
      children: (
        <Collapsible
          // One prompt is always there to see.
          open={open || !many}
          onOpenChange={(next) => {
            // What isn't listed can't be undone either.
            if (!next) setGone([]);
            setOpen(next);
          }}
        >
          {(many || paused) && (
            <div
              data-slot="prompt-queue-header"
              className={cn(
                "flex min-w-0 flex-wrap items-center gap-x-2 px-1 text-muted-foreground",
                size === "sm" ? "min-h-7 text-xs" : "min-h-8 text-[0.8125rem]",
              )}
            >
              {many && (
                <CollapsibleTrigger className="group/prompt-queue-trigger flex min-h-6 cursor-(--glowyx-cursor-action,pointer) items-center gap-2 rounded-md px-1 font-medium hover:text-foreground">
                  <ChevronDownIcon
                    aria-hidden="true"
                    data-slot="prompt-queue-chevron"
                    className="size-3.5 shrink-0 -rotate-90 transition-transform duration-150 group-data-panel-open/prompt-queue-trigger:rotate-0 motion-reduce:transition-none rtl:rotate-90"
                  />
                  <span data-slot="prompt-queue-count" className="tabular-nums">
                    {words.count(items.length)}
                  </span>
                </CollapsibleTrigger>
              )}
              {paused && (
                <span
                  data-slot="prompt-queue-paused"
                  className="ms-auto flex items-center gap-1.5 ps-1"
                >
                  <TriangleAlertIcon
                    aria-hidden="true"
                    data-slot="prompt-queue-paused-icon"
                    className="size-3.5 shrink-0 text-foreground"
                  />
                  <span
                    data-slot="prompt-queue-paused-label"
                    className="font-medium text-foreground"
                  >
                    {words.paused}
                  </span>
                  {onResume && (
                    <Button
                      data-slot="prompt-queue-resume"
                      variant="outline"
                      size="sm"
                      className="h-6 px-2.5 text-xs"
                      onClick={onResume}
                    >
                      {words.resume}
                    </Button>
                  )}
                </span>
              )}
            </div>
          )}
          <CollapsibleContent className="text-[length:inherit]">
            <ol
              ref={listRef}
              data-slot="prompt-queue-list"
              aria-label={label}
              className="relative m-0 max-h-(--glowyx-prompt-queue-list-height,--spacing(48)) list-none overflow-y-auto overscroll-contain p-1"
            >
              {rows.map(({ item, removed }) =>
                removed ? (
                  <RemovedRow
                    key={item.id}
                    size={size}
                    timeout={undoTimeout}
                    words={words}
                    name={firstWords(item, words)}
                    isKept={() => !pressed.current}
                    onUndo={() => undo(item)}
                    onGone={() => forget(item.id)}
                  />
                ) : (
                  <PromptQueueItem
                    key={item.id}
                    {...order.itemProps(item.id)}
                    className={cn(
                      items.length > 1 && onItemsChange && "cursor-(--glowyx-cursor-drag,grab)",
                    )}
                    size={size}
                    text={item.text}
                    attachments={item.attachments}
                    labels={labels}
                    first={item === items[0]}
                    last={item === items[items.length - 1]}
                    {...(onItemsChange && {
                      onRemove: () => remove(item),
                      ...(items.length > 1 && {
                        onMoveUp: () => move(item, "back"),
                        onMoveDown: () => move(item, "forward"),
                      }),
                    })}
                    onEdit={onEdit && (() => edit(item))}
                    onSendNow={onSendNow && (() => sendNow(item))}
                  />
                ),
              )}
            </ol>
          </CollapsibleContent>
          {region}
          {order.region}
        </Collapsible>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      "data-size": size,
      "data-paused": paused ? "" : undefined,
      onFocus: (event: FocusEvent<HTMLElement>) => {
        const button = event.target as HTMLElement;
        const row = button.closest("li");
        const index = row ? [...(list.current?.children ?? [])].indexOf(row) : -1;
        const id = rows[index]?.item.id;
        if (id !== undefined) hold(id, button.dataset.slot);
      },
      onPointerDownCapture: () => {
        pressed.current = true;
      },
      onKeyDownCapture: () => {
        pressed.current = false;
      },
      // React says nothing of a focus that goes because its button is taken away or moved.
      onBlur: () => {
        held.current = null;
      },
    },
  );
  return rows.length > 0 ? strip : null;
  // forwardRef drops the type parameter, which hands your own fields back to you.
}) as <Item extends PromptQueueEntry = PromptQueueEntry>(
  props: PromptQueueProps<Item> & RefAttributes<HTMLElement>,
) => ReactElement | null;

interface RemovedRowProps {
  size: Size;
  timeout: number;
  words: PromptQueueLabels;
  name: string;
  /** Whether a focus that comes now holds the row. */
  isKept: () => boolean;
  onUndo: () => void;
  onGone: () => void;
}

/** Stands for a while where a removed prompt was. */
function RemovedRow({ size, timeout, words, name, isKept, onUndo, onGone }: RemovedRowProps) {
  // It waits for whoever points at it or has come to it by keyboard.
  const [over, setOver] = useState(false);
  const [focused, setFocused] = useState(false);
  const leave = useStableCallback(onGone);
  const waits = over || focused;
  useEffect(() => {
    if (waits) return;
    const timer = setTimeout(leave, timeout);
    return () => clearTimeout(timer);
  }, [waits, timeout, leave]);

  return (
    <li
      data-slot="prompt-queue-removed"
      className={cn(rowClasses.base, rowClasses.size[size], "text-muted-foreground")}
      onPointerEnter={(event) => setOver(event.pointerType === "mouse")}
      onPointerLeave={() => setOver(false)}
    >
      <div data-slot="prompt-queue-item-row" className="flex h-full items-center gap-2 ps-2 pe-1">
        <span data-slot="prompt-queue-removed-label" className="min-w-0 flex-1 truncate">
          {words.removed}
        </span>
        <Button
          data-slot="prompt-queue-undo"
          variant="ghost"
          size="sm"
          className="h-6 px-2.5 text-foreground text-xs"
          aria-label={words.action(words.undo, name)}
          onFocus={() => setFocused(isKept())}
          onBlur={() => setFocused(false)}
          onClick={onUndo}
        >
          {words.undo}
        </Button>
      </div>
    </li>
  );
}
