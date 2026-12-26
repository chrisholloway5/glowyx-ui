"use client";

import { cn } from "cn";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CheckIcon,
  GripVerticalIcon,
  PlusIcon,
  XIcon,
} from "lucide-react";
import {
  forwardRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { useAnnounce } from "../../hooks/use-announce.js";
import { moveItem, useDragOrder } from "../../hooks/use-drag-order.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { asciiDigits } from "../../lib/decimal-text.js";
import { Button } from "./button.js";
import { FormValue, type FormValueField } from "./form-value.js";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "./menu.js";

export interface RankingListItem {
  /** What the form gets. No two items have the same. */
  value: string;
  /** What people read. It goes into the name of every button too. */
  label: string;
  /** A line below the label. */
  description?: ReactNode | undefined;
  /** An icon or a small picture before the label. Decoration, so it isn't read. */
  media?: ReactNode | undefined;
}

export interface RankingListLabels {
  /** The handle. Default "Move Price, place 2 of 5". */
  handle: (item: string, place: number, count: number) => string;
  /** The field with the number. Default "Place of Price, 1 to 5". */
  place: (item: string, count: number) => string;
  /** Default "Move Price up". */
  up: (item: string) => string;
  /** Default "Move Price down". */
  down: (item: string) => string;
  /** The entries of the handle's menu. Default "Move up", "Move down", "Move to the top" and "Move to the bottom". */
  moveUp: string;
  moveDown: string;
  moveToTop: string;
  moveToBottom: string;
  /** What a screen reader reads after a move. Default "Price, place 1 of 5". */
  moved: (item: string, place: number, count: number) => string;
  /** The button that takes the order as it is for an answer. Default "Keep this order". */
  keep: string;
  /** Stands there once there is an answer. Default "This is your order". */
  kept: string;
  /** The heading over the chosen ones. Default "Your top 3", or "Your ranking" without `max`. */
  ranking: (max: number | undefined) => string;
  /** Beside it. Default "1 of 3". */
  chosen: (count: number, most: number) => string;
  /** The heading over the others. Default "Not ranked". */
  notRanked: string;
  /** In the empty place for the next one. Default "Choose from the list below". */
  empty: string;
  /** When `max` is reached. It is read after the others then. Default "Take one out to choose another." */
  full: string;
  /** What a press on one of the others does. Read after its label. Default "Add to your ranking". */
  add: string;
  /** Default "Take Kyoto out". */
  remove: (item: string) => string;
  /** What a screen reader reads after that. Default "Kyoto, not ranked". */
  removed: (item: string) => string;
}

const defaultLabels: RankingListLabels = {
  handle: (item, place, count) => `Move ${item}, place ${place} of ${count}`,
  place: (item, count) => `Place of ${item}, 1 to ${count}`,
  up: (item) => `Move ${item} up`,
  down: (item) => `Move ${item} down`,
  moveUp: "Move up",
  moveDown: "Move down",
  moveToTop: "Move to the top",
  moveToBottom: "Move to the bottom",
  moved: (item, place, count) => `${item}, place ${place} of ${count}`,
  keep: "Keep this order",
  kept: "This is your order",
  ranking: (max) => (max === undefined ? "Your ranking" : `Your top ${max}`),
  chosen: (count, most) => `${count} of ${most}`,
  notRanked: "Not ranked",
  empty: "Choose from the list below",
  full: "Take one out to choose another.",
  add: "Add to your ranking",
  remove: (item) => `Take ${item} out`,
  removed: (item) => `${item}, not ranked`,
};

export interface RankingListOwnProps {
  /** What is put in order. Until somebody answers, it shows in this order. */
  items: readonly RankingListItem[];
  /** The values from first to last. `null` is no answer yet. */
  value?: readonly string[] | null | undefined;
  /** The order at the start, and after a form's reset. Default `null`, no answer. */
  defaultValue?: readonly string[] | null | undefined;
  /** Runs with the new order, once for each move. */
  onValueChange?: ((value: string[]) => void) | undefined;
  /** People choose at most so many, and rank those: "your top 3". Default: all are ranked. */
  max?: number | undefined;
  /** People choose what they rank, one after the other, without a limit. Default `false`. */
  startEmpty?: boolean | undefined;
  /**
   * What moves an item: a handle to drag, which also opens a menu, buttons for one place up and
   * down, or both. Default `"handle"`.
   */
  controls?: "handle" | "buttons" | "both" | undefined;
  /** Shows the places as numbers. They can be typed over. Default `true`. */
  numbered?: boolean | undefined;
  /** The height of a row: at least 40, 48 or 56px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The words, for another language. */
  labels?: Partial<RankingListLabels> | undefined;
  /** The language of the numbers. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The name in the form's data, which has an entry for each value, from first to last. */
  name?: string | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** Holds the form back until there is an answer. Default `false`. */
  required?: boolean | undefined;
  disabled?: boolean | undefined;
  /** Shows the order, which is sent and can't be changed. Default `false`. */
  readOnly?: boolean | undefined;
}

export type RankingListProps = RankingListOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof RankingListOwnProps | "children">;

const rowSizes = {
  sm: "min-h-(--glowyx-ranking-list-height,--spacing(10)) gap-2 px-1.5 py-1 text-[0.8125rem]/snug",
  md: "min-h-(--glowyx-ranking-list-height,--spacing(12)) gap-2.5 px-2 py-1.5 text-sm/snug",
  lg: "min-h-(--glowyx-ranking-list-height,--spacing(14)) gap-3 px-2.5 py-2 text-base/snug",
};
// Wide enough for two digits, and a pill with three. iOS zooms into a field with less than 16px.
const numberSizes = {
  sm: "h-6 min-w-6 text-xs",
  md: "h-7 min-w-7 text-[0.8125rem]",
  lg: "h-8 min-w-8 text-sm",
};
const wideNumber = { sm: "w-8", md: "w-9", lg: "w-10" };
const narrowNumber = { sm: "w-6", md: "w-7", lg: "w-8" };
const mediaSizes = { sm: "[&>svg]:size-4", md: "[&>svg]:size-4.5", lg: "[&>svg]:size-5" };

const numberClasses =
  "inline-flex shrink-0 items-center justify-center rounded-full border p-0 text-center font-medium tabular-nums leading-none [print-color-adjust:exact]";

/** The colours of a number: the first place, the others, and places that nobody has given yet. */
const numberTone = (place: number, answered: boolean) =>
  !answered
    ? "border-input border-dashed bg-transparent text-muted-foreground"
    : place === 1
      ? "border-transparent bg-primary text-primary-foreground forced-colors:border-[CanvasText]"
      : "border-transparent bg-muted text-foreground forced-colors:border-[CanvasText]";

const GLIDE = { duration: 200, easing: "cubic-bezier(0.2, 0, 0, 1)" };
/** How long after a press its click may still be on the way, in milliseconds. */
const CLICK = 50;

const unsorted: readonly string[] = [];

const sameOrder = (a: readonly string[] | null, b: readonly string[] | null) =>
  a === b || (a?.length === b?.length && a?.every((value, index) => value === b?.[index]) === true);

/**
 * Asks people to put options in order of importance. An order that nobody has touched is no answer,
 * so `required` holds until something is moved or "Keep this order" is pressed. For things that only
 * have to be moved, take `useDragOrder`.
 *
 * `className`, `ref` and the rest of the props go to the element around it, `aria-label`,
 * `aria-labelledby` and `aria-describedby` to the group of lists in it.
 */
export const RankingList = forwardRef<HTMLDivElement, RankingListProps>(function RankingList(
  {
    items,
    value,
    defaultValue = null,
    onValueChange,
    max,
    startEmpty = false,
    controls = "handle",
    numbered = true,
    size = "md",
    labels,
    locale,
    name,
    form,
    required,
    disabled,
    readOnly = false,
    className,
    "aria-label": label,
    "aria-labelledby": labelledBy,
    "aria-describedby": describedBy,
    ...props
  },
  forwardedRef,
) {
  const { key, ref } = useFormReset(forwardedRef);
  const [current, setCurrent] = useResetValue<readonly string[] | null>(
    key,
    value,
    defaultValue,
    sameOrder,
  );
  const first = useRef<HTMLElement>(null);

  // What an old answer has and the question no longer does is left out.
  const known = new Set(items.map((item) => item.value));
  const answer = [...new Set(current)].filter((value) => known.has(value));

  return (
    <div
      ref={ref}
      data-slot="ranking-list"
      data-size={size}
      className={cn("relative w-full min-w-0", className)}
      {...props}
    >
      <FormValue
        value={answer.length > 0 ? answer.slice(0, max) : null}
        name={name}
        form={form}
        required={required}
        disabled={disabled}
        readOnly={readOnly}
        focusRef={first}
      >
        {(field) => (
          <Lists
            items={items}
            answer={answer}
            onAnswer={(next) => {
              setCurrent(next);
              onValueChange?.(next);
            }}
            first={first}
            field={field}
            name={{
              "aria-label": label,
              "aria-labelledby": labelledBy ?? (label ? undefined : field["aria-labelledby"]),
              "aria-describedby":
                [describedBy, field["aria-describedby"]].filter(Boolean).join(" ") || undefined,
            }}
            max={max}
            choosing={startEmpty || max !== undefined}
            resetKey={key}
            controls={controls}
            numbered={numbered}
            size={size}
            labels={labels}
            locale={locale}
            form={form}
            readOnly={readOnly}
          />
        )}
      </FormValue>
    </div>
  );
});

type Look = {
  [Prop in "items" | "controls" | "numbered" | "size"]: NonNullable<RankingListOwnProps[Prop]>;
} & Pick<RankingListOwnProps, "max" | "labels" | "locale" | "form">;

interface ListsProps extends Look {
  answer: readonly string[];
  onAnswer: (next: string[]) => void;
  /** Gets what takes the focus when the answer is wrong. */
  first: RefObject<HTMLElement | null>;
  field: FormValueField;
  name: HTMLAttributes<HTMLDivElement>;
  /** Whether people choose what they rank. */
  choosing: boolean;
  /** Another one after each reset of the form. */
  resetKey: number;
  readOnly: boolean;
}

/** All that is seen. A component of its own, since only a Field knows whether it is disabled. */
function Lists({
  items,
  answer,
  onAnswer,
  first,
  field,
  name,
  max,
  choosing,
  resetKey,
  controls,
  numbered,
  size,
  labels: ownLabels,
  locale: ownLocale,
  form,
  readOnly,
}: ListsProps) {
  const labels = { ...defaultLabels, ...ownLabels };
  const locale = useFormatLocale(ownLocale);
  const write = (number: number) =>
    new Intl.NumberFormat(locale, { useGrouping: false }).format(number);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { announce, region } = useAnnounce();
  const fixed = field.disabled || readOnly;

  const byValue = new Map(items.map((item) => [item.value, item]));
  const labelOf = (value: string) => byValue.get(value)?.label ?? value;
  const all = items.map((item) => item.value);
  const most = Math.min(max ?? all.length, all.length);
  // New items that an old answer doesn't have yet come last.
  const ranked = choosing
    ? answer.slice(0, most)
    : [...answer, ...all.filter((value) => !answer.includes(value))];
  const answered = answer.length > 0;
  const full = ranked.length >= most;

  /** The order of those that aren't ranked, once somebody has dragged one of them. */
  const [stock, setStock] = useResetValue<readonly string[]>(resetKey, undefined, unsorted);
  const rest = choosing
    ? [
        ...stock.filter((value) => byValue.has(value)),
        ...all.filter((value) => !stock.includes(value)),
      ].filter((value) => !ranked.includes(value))
    : [];

  // The button stays for whoever saw it, or the page would jump with the first move.
  const asks = !choosing && !fixed && all.length > 0;
  // From the start: a server of React 18 gives other ids to a list that changes its state while it renders first.
  const [asked, setAsked] = useState(asks && !answered);
  if (asks && !answered && !asked) setAsked(true);

  // ---- Moving, by anything but a drag and the handle's menu.

  const gliding = useRef<Animation[]>([]);
  /** Puts rows that are still on their way where they belong. */
  const land = () => {
    for (const animation of gliding.current.splice(0)) animation.cancel();
  };
  const rowOf = (value: string) =>
    Array.from(
      root.current?.querySelectorAll<HTMLElement>("[data-slot=ranking-list-item]") ?? [],
    ).find((row) => row.dataset.value === value);
  const places = () =>
    new Map(
      Array.from(
        root.current?.querySelectorAll<HTMLElement>("[data-slot=ranking-list-item]") ?? [],
        (row) => [row.dataset.value, row.getBoundingClientRect()] as const,
      ),
    );
  /** A move that the owner hasn't taken over yet, to be told once it has. */
  const untold = useRef<{ order: string[]; words: string } | null>(null);
  useIsomorphicLayoutEffect(() => {
    if (!untold.current || !sameOrder(ranked, untold.current.order)) return;
    announce(untold.current.words);
    untold.current = null;
  });
  /**
   * Changes the order and lets the rows glide there. What has the focus keeps it. Says whether the
   * owner has taken it over.
   */
  const move = (next: string[], moved: string, words: string): boolean => {
    const group = root.current;
    if (!group) return false;
    untold.current = { order: next, words };
    const active = (group.getRootNode() as Document | ShadowRoot)
      .activeElement as HTMLElement | null;
    const before = places();
    flushSync(() => onAnswer(next));
    const taken = untold.current === null;
    land();
    // A row that goes to another place in the page loses the focus on its way.
    if (active && group.contains(active)) active.focus({ preventScroll: true });
    rowOf(moved)?.scrollIntoView?.({ block: "nearest" });
    if (reduced) return taken;
    for (const [value, now] of places()) {
      const was = before.get(value);
      const row = value === undefined ? undefined : rowOf(value);
      if (!was || !row || Math.abs(was.top - now.top) < 0.5) continue;
      const way = [{ transform: `translateY(${was.top - now.top}px)` }, { transform: "none" }];
      const animation = row.animate?.(way, GLIDE);
      if (animation) gliding.current.push(animation);
    }
    return taken;
  };

  const moveTo = useStableCallback((value: string, index: number) => {
    const from = ranked.indexOf(value);
    const to = Math.min(Math.max(index, 0), ranked.length - 1);
    if (from < 0 || from === to) return;
    const words = labels.moved(labelOf(value), to + 1, ranked.length);
    move(moveItem(ranked, from, to), value, words);
  });

  const press = (selector: string, value: string | undefined) => {
    const row = value === undefined ? undefined : rowOf(value);
    const button = row?.querySelector<HTMLElement>(selector);
    button?.focus({ preventScroll: true });
    return button !== null && button !== undefined;
  };
  const addButton = "[data-slot=ranking-list-add]";
  const removeButton = "[data-slot=ranking-list-remove]";
  const add = (value: string) => {
    if (full) {
      announce(labels.full);
      return;
    }
    const next = rest[rest.indexOf(value) + 1] ?? rest[rest.indexOf(value) - 1];
    const place = ranked.length + 1;
    if (!move([...ranked, value], value, labels.moved(labelOf(value), place, place))) return;
    // On to the next choice, or to what was chosen when that was the last one.
    if (place === most || !press(addButton, next)) press("input,button", value);
  };
  const remove = (value: string) => {
    const at = ranked.indexOf(value);
    const next = ranked[at + 1] ?? ranked[at - 1];
    const others = ranked.filter((other) => other !== value);
    if (!move(others, value, labels.removed(labelOf(value)))) return;
    if (!press(removeButton, next)) press(addButton, value);
  };

  // ---- Dragging, and the handle's keys and menu.

  const {
    groupProps,
    itemProps,
    handleProps,
    dragging,
    moves,
    region: dragRegion,
  } = useDragOrder({
    groups: [
      { id: "ranked", items: ranked, accepts: () => !full },
      ...(choosing ? [{ id: "rest", label: labels.notRanked, items: rest }] : []),
    ],
    itemLabel: labelOf,
    disabled: fixed,
    onMove: ({ item, from, to }) => {
      land();
      if (to.group === "rest") {
        const others = rest.filter((other) => other !== item);
        const chosen = ranked.filter((other) => other !== item);
        setStock([...others.slice(0, to.index), item, ...others.slice(to.index), ...chosen]);
        if (from.group === "ranked") onAnswer(chosen);
        return;
      }
      const others = ranked.filter((other) => other !== item);
      onAnswer([...others.slice(0, to.index), item, ...others.slice(to.index)]);
    },
    labels: {
      up: labels.moveUp,
      down: labels.moveDown,
      toStart: labels.moveToTop,
      toEnd: labels.moveToBottom,
      moved: ({ item, position, count, group }) =>
        group === labels.notRanked ? labels.removed(item) : labels.moved(item, position, count),
    },
  });

  // The numbers count up again while something is still being dragged.
  let shown = ranked;
  if (dragging) {
    shown = ranked.filter((value) => value !== dragging.item);
    if (dragging.over.group === "ranked") shown.splice(dragging.over.index, 0, dragging.item);
  }

  // Where it would land. Not from where the others are now, as they are still on their way.
  const frame = useRef<HTMLLIElement>(null);
  useIsomorphicLayoutEffect(() => {
    const list = frame.current?.parentElement;
    if (!dragging || !frame.current || !list) return;
    const height = (value: string) => rowOf(value)?.offsetHeight ?? 0;
    const gap = Number.parseFloat(getComputedStyle(list).rowGap) || 0;
    const top = shown
      .slice(0, dragging.over.index)
      .reduce((sum, value) => sum + height(value) + gap, 0);
    frame.current.style.top = `${top}px`;
    frame.current.style.height = `${height(dragging.item)}px`;
  });

  // ---- Typing a place.

  const [draft, setDraft] = useState<{ value: string; text: string } | null>(null);
  /** Ends the press in here that hasn't become a click yet. */
  const endPress = useRef<(() => void) | null>(null);
  /** A number that waits for the end of the press. */
  const waiting = useRef<(() => void) | null>(null);
  const later = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** The number has the focus since this press. */
  const isFresh = useRef(false);
  useEffect(
    () => () => {
      waiting.current = null;
      endPress.current?.();
      clearTimeout(later.current);
    },
    [],
  );

  const finish = useStableCallback((typed: NonNullable<typeof draft>) => {
    setDraft(null);
    const place = Number.parseInt(asciiDigits(typed.text), 10);
    if (!Number.isNaN(place)) moveTo(typed.value, place - 1);
  });
  const leave = (toInside: boolean) => {
    if (!draft) return;
    // The rows must not change places under a press, or its click would go to another one.
    if (endPress.current) waiting.current = () => finish(draft);
    // Nor before the focus has arrived.
    else if (toInside) later.current = setTimeout(() => finish(draft));
    else finish(draft);
  };
  const startPress = () => {
    land();
    const view = root.current?.ownerDocument.defaultView ?? window;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const up = () => {
      timer = setTimeout(end, CLICK);
    };
    const end = () => {
      clearTimeout(timer);
      view.removeEventListener("pointerup", up, true);
      view.removeEventListener("pointercancel", up, true);
      view.removeEventListener("pointerdown", end, true);
      endPress.current = null;
      waiting.current?.();
      waiting.current = null;
    };
    endPress.current = end;
    view.addEventListener("pointerup", up, true);
    view.addEventListener("pointercancel", up, true);
    // The next press may be on a button that sends the form.
    view.addEventListener("pointerdown", end, true);
  };

  const onNumberKey = (event: KeyboardEvent<HTMLInputElement>, value: string, index: number) => {
    if (event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Enter") {
      // It would send the form.
      event.preventDefault();
      if (draft) finish(draft);
      event.currentTarget.select();
    } else if (event.key === "Escape" && draft) {
      // It takes back the number, and leaves the dialog around it open.
      event.preventDefault();
      event.stopPropagation();
      setDraft(null);
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      setDraft(null);
      moveTo(value, index + (event.key === "ArrowUp" ? -1 : 1));
    }
  };

  // ---- What it draws.

  // Without a list of what it depends on: after each move another one is the first.
  useImperativeHandle(
    first,
    () =>
      root.current?.querySelector(
        ":is(input,button):not(:disabled,[aria-disabled=true])",
      ) as HTMLElement,
  );

  const numberBox = cn(
    numberClasses,
    numberSizes[size],
    (all.length > 99 ? wideNumber : narrowNumber)[size],
  );
  const words = ({ label, description, media }: RankingListItem) => (
    <>
      {media != null && (
        <span
          aria-hidden="true"
          data-slot="ranking-list-media"
          className={cn("flex shrink-0 items-center text-muted-foreground", mediaSizes[size])}
        >
          {media}
        </span>
      )}
      <span
        data-slot="ranking-list-text"
        className="flex min-w-0 flex-1 flex-col text-start wrap-anywhere"
      >
        <span data-slot="ranking-list-label" className="font-medium">
          {label}
        </span>
        {description != null && (
          <span
            data-slot="ranking-list-description"
            className="font-normal text-muted-foreground text-xs/snug"
          >
            {description}
          </span>
        )}
      </span>
    </>
  );
  const quiet = "text-muted-foreground hover:text-foreground";
  const small = size === "sm" ? "icon-xs" : "icon-sm";

  const drawRanked = (value: string, index: number) => {
    const item = byValue.get(value) as RankingListItem;
    const place = shown.indexOf(value) + 1 || index + 1;
    const entries = moves(value).filter(({ key }) => !key.startsWith("group:"));
    return (
      <li
        key={value}
        {...itemProps(value)}
        data-slot="ranking-list-item"
        data-value={value}
        className={cn(
          "relative flex items-center rounded-(--glowyx-ranking-list-radius,--theme(--radius-md)) border border-input bg-background text-foreground",
          rowSizes[size],
          readOnly && "bg-muted",
          field.invalid && "border-destructive forced-colors:border-dashed",
          "transition-shadow duration-150 motion-reduce:transition-none",
          "data-dragging:border-ring data-dragging:shadow-[shadow:var(--glowyx-shadow-drag,var(--popup-shadow,0_12px_32px_oklch(0.18_0.02_265_/_0.2)))]",
        )}
      >
        {numbered &&
          (fixed ? (
            <span
              aria-hidden="true"
              data-slot="ranking-list-number"
              className={cn(
                numberBox,
                numberTone(place, answered),
                // The row has the same grey.
                readOnly && place > 1 && "bg-background",
              )}
              suppressHydrationWarning
            >
              {write(place)}
            </span>
          ) : (
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              enterKeyHint="done"
              form={form}
              data-slot="ranking-list-number"
              aria-label={labels.place(item.label, ranked.length)}
              value={draft?.value === value ? draft.text : write(place)}
              onFocus={(event) => {
                isFresh.current = true;
                event.currentTarget.select();
              }}
              // In Safari the end of the press would put the caret there, and what is typed would be added
              // to the old number.
              onMouseUp={(event) => {
                if (isFresh.current) event.preventDefault();
                isFresh.current = false;
              }}
              onChange={(event) => setDraft({ value, text: event.currentTarget.value.trim() })}
              onKeyDown={(event) => onNumberKey(event, value, index)}
              onBlur={(event) =>
                leave(root.current?.contains(event.relatedTarget as Node | null) ?? false)
              }
              className={cn(
                numberBox,
                numberTone(place, answered),
                "pointer-coarse:text-[1rem] cursor-text selection:bg-transparent hover:border-ring focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
              )}
            />
          ))}
        {words(item)}
        {!fixed && (
          <span data-slot="ranking-list-controls" className="flex shrink-0 items-center">
            {controls !== "handle" &&
              ([-1, 1] as const).map((by) => (
                <Button
                  key={by}
                  variant="ghost"
                  size={small}
                  data-slot={by < 0 ? "ranking-list-up" : "ranking-list-down"}
                  aria-label={(by < 0 ? labels.up : labels.down)(item.label)}
                  // At the end it keeps the focus, for the way back.
                  disabled={by < 0 ? index === 0 : index === ranked.length - 1}
                  focusableWhenDisabled
                  className={quiet}
                  onClick={() => moveTo(value, index + by)}
                >
                  {by < 0 ? (
                    <ArrowUpIcon aria-hidden="true" />
                  ) : (
                    <ArrowDownIcon aria-hidden="true" />
                  )}
                </Button>
              ))}
            {choosing && (
              <Button
                variant="ghost"
                size={small}
                data-slot="ranking-list-remove"
                className={quiet}
                aria-label={labels.remove(item.label)}
                onClick={() => remove(value)}
              >
                <XIcon aria-hidden="true" />
              </Button>
            )}
            {controls !== "buttons" && (
              <Menu>
                <MenuTrigger
                  render={
                    <Button
                      variant="ghost"
                      size={small}
                      className={cn(
                        quiet,
                        "cursor-(--glowyx-cursor-drag,grab) active:cursor-grabbing",
                      )}
                    />
                  }
                  {...handleProps(value)}
                  aria-label={labels.handle(item.label, index + 1, ranked.length)}
                  data-slot="ranking-list-handle"
                  // With nothing to change places with, there is nothing in the menu.
                  disabled={entries.length === 0}
                >
                  <GripVerticalIcon aria-hidden="true" />
                </MenuTrigger>
                <MenuContent align="end">
                  {entries.map(({ key, label, run }) => (
                    <MenuItem key={key} onClick={run}>
                      {label}
                    </MenuItem>
                  ))}
                </MenuContent>
              </Menu>
            )}
          </span>
        )}
      </li>
    );
  };

  const drawRest = (value: string) => {
    const item = byValue.get(value) as RankingListItem;
    const { onPointerDown, onMouseDown, ref } = handleProps(value);
    const rowClasses = cn(
      "flex w-full items-center rounded-[inherit] border border-input bg-transparent text-foreground",
      rowSizes[size],
    );
    return (
      <li
        key={value}
        {...itemProps(value)}
        data-slot="ranking-list-item"
        data-value={value}
        className="rounded-(--glowyx-ranking-list-radius,--theme(--radius-md)) bg-background data-dragging:shadow-[shadow:var(--glowyx-shadow-drag,var(--popup-shadow,0_12px_32px_oklch(0.18_0.02_265_/_0.2)))]"
      >
        {readOnly ? (
          // Nothing to press, so no stop for the Tab key either.
          <div data-slot="ranking-list-other" className={rowClasses}>
            <span
              aria-hidden="true"
              data-slot="ranking-list-plus"
              className={cn(numberBox, "border-transparent")}
            />
            {words(item)}
          </div>
        ) : (
          <button
            ref={ref as (element: HTMLButtonElement | null) => void}
            type="button"
            disabled={field.disabled}
            aria-disabled={fixed || full || undefined}
            aria-describedby={full && !fixed ? `${id}-full` : `${id}-add`}
            data-slot="ranking-list-add"
            // A mouse may drag it up from here. A finger scrolls the page, and a tap does the same.
            onPointerDown={(event) => {
              if (event.pointerType === "mouse") onPointerDown?.(event);
            }}
            onMouseDown={onMouseDown}
            onClick={() => add(value)}
            className={cn(
              rowClasses,
              "transition-colors duration-150 motion-reduce:transition-none",
              "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
              "not-aria-disabled:cursor-(--glowyx-cursor-action,pointer) not-aria-disabled:hover:bg-muted aria-disabled:cursor-default",
            )}
          >
            <span
              aria-hidden="true"
              data-slot="ranking-list-plus"
              className={cn(
                numberBox,
                "border-transparent text-muted-foreground",
                // What is out of use is faded as a whole.
                full && !field.disabled && "opacity-40",
              )}
            >
              <PlusIcon data-slot="ranking-list-plus-icon" className="size-4" />
            </span>
            {words(item)}
          </button>
        )}
      </li>
    );
  };

  // As many as there will be when they are few, so that the list below stays where it is.
  const free = most - ranked.length;
  const slots = !choosing || free <= 0 ? 0 : max !== undefined && most <= 5 ? free : 1;
  const heading = "flex flex-wrap items-baseline gap-x-2 font-medium text-foreground text-sm";
  const aside = "font-normal text-muted-foreground text-xs";
  const rows =
    "relative m-0 flex list-none flex-col gap-(--glowyx-ranking-list-gap,--spacing(2)) p-0";

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset takes its name from a legend only, and a Field has a label
    <div
      ref={root}
      role="group"
      id={field.id}
      {...name}
      data-slot="ranking-list-group"
      aria-disabled={field.disabled || undefined}
      data-disabled={field.disabled ? "" : undefined}
      data-readonly={readOnly ? "" : undefined}
      data-invalid={field.invalid ? "" : undefined}
      onFocus={field.onFocus}
      onBlur={field.onBlur}
      onPointerDownCapture={startPress}
      className="flex flex-col gap-2 data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50 forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100"
    >
      {choosing && (
        <div data-slot="ranking-list-heading" className={heading}>
          <span id={`${id}-ranked`}>{labels.ranking(max === undefined ? undefined : most)}</span>
          <span
            id={`${id}-count`}
            data-slot="ranking-list-count"
            // It begins with a number, which has no direction of its own.
            dir="auto"
            className={cn(aside, "tabular-nums")}
          >
            {labels.chosen(ranked.length, most)}
          </span>
        </div>
      )}
      <ol
        {...groupProps("ranked")}
        // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without bullets for none.
        role="list"
        aria-labelledby={choosing ? `${id}-ranked ${id}-count` : undefined}
        data-slot="ranking-list-ranked"
        className={rows}
      >
        {ranked.map(drawRanked)}
        {Array.from({ length: slots }, (_, index) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: an empty place is its number
            key={`slot-${index}`}
            aria-hidden="true"
            data-slot="ranking-list-slot"
            className={cn(
              "flex items-center rounded-(--glowyx-ranking-list-radius,--theme(--radius-md)) border border-input border-dashed text-muted-foreground",
              rowSizes[size],
              field.invalid && "border-destructive",
            )}
          >
            {numbered && (
              <span
                data-slot="ranking-list-number"
                className={cn(numberBox, numberTone(0, false), "border-transparent")}
                suppressHydrationWarning
              >
                {write(ranked.length + index + 1)}
              </span>
            )}
            {index === 0 && !fixed && labels.empty}
          </li>
        ))}
        {dragging?.over.group === "ranked" && (
          <li
            ref={frame as RefObject<HTMLLIElement>}
            aria-hidden="true"
            data-slot="ranking-list-frame"
            className="pointer-events-none absolute inset-x-0 rounded-(--glowyx-ranking-list-radius,--theme(--radius-md)) border border-ring border-dashed bg-muted/50"
          />
        )}
      </ol>
      {choosing && (
        <>
          <div
            data-slot="ranking-list-heading"
            className={cn(heading, "mt-2", rest.length === 0 && "invisible")}
          >
            <span id={`${id}-rest`}>{labels.notRanked}</span>
            {full && !fixed && (
              <span id={`${id}-full`} data-slot="ranking-list-full" className={aside}>
                {labels.full}
              </span>
            )}
          </div>
          <ul
            {...groupProps("rest")}
            // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without bullets for none.
            role="list"
            aria-labelledby={`${id}-rest`}
            data-slot="ranking-list-rest"
            className={rows}
          >
            {rest.map(drawRest)}
          </ul>
          <span hidden id={`${id}-add`}>
            {labels.add}
          </span>
        </>
      )}
      {asks && asked && (
        <div data-slot="ranking-list-footer" className="flex min-h-8 items-center">
          {answered ? (
            <span
              data-slot="ranking-list-kept"
              className="flex items-center gap-1.5 text-muted-foreground text-sm"
            >
              <CheckIcon aria-hidden="true" className="size-4 shrink-0 text-primary" />
              {labels.kept}
            </span>
          ) : (
            <Button
              variant="outline"
              size="sm"
              data-slot="ranking-list-keep"
              onClick={() => {
                onAnswer(ranked);
                announce(labels.kept);
                // The button goes, and the focus would go with it.
                first.current?.focus({ preventScroll: true });
              }}
            >
              {labels.keep}
            </Button>
          )}
        </div>
      )}
      {region}
      {dragRegion}
    </div>
  );
}
