"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  createContext,
  type FocusEvent,
  type ForwardedRef,
  forwardRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  memo,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import {
  FieldGroupInput,
  type UseFieldGroupReturn,
  useFieldGroup,
} from "../../hooks/use-field-group.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useToday } from "../../hooks/use-now.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import {
  dateFieldNames,
  dateFieldOrder,
  formatDate,
  type HourCycle,
  normalizeDigits,
} from "../../lib/date-format.js";
import { dayHalves } from "../../lib/date-segments.js";
import {
  clampDate,
  daysOfMonth,
  isPlainDate,
  minutesToTime,
  type PlainDate,
  type PlainTime,
  parseTime,
  timeToMinutes,
} from "../../lib/date-utils.js";
import { observeSize } from "../../lib/observe-size.js";
import type { InstantLike, TimeZoneId } from "../../lib/time-zone.js";

export interface WheelPickerOwnProps {
  /** Rows of 32, 36 or 44px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** How many rows are seen at once. Default `5`. */
  visibleItems?: 3 | 5 | undefined;
  /** Takes every column out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** The columns can be focused and read, and don't roll. Default `false`. */
  readOnly?: boolean | undefined;
  /** Marks the wheel as wrong. Default `false`. */
  invalid?: boolean | undefined;
}

export type WheelPickerProps = WheelPickerOwnProps & HTMLAttributes<HTMLDivElement>;

type Look = Required<{
  [Prop in keyof WheelPickerOwnProps]: NonNullable<WheelPickerOwnProps[Prop]>;
}>;

const LookContext = createContext<Look>({
  size: "md",
  visibleItems: 5,
  disabled: false,
  readOnly: false,
  invalid: false,
});

const sizeClasses = {
  sm: "text-[0.8125rem] [--glowyx-wheel-picker-row:var(--glowyx-wheel-picker-row-height,2rem)]",
  md: "text-sm [--glowyx-wheel-picker-row:var(--glowyx-wheel-picker-row-height,2.25rem)]",
  lg: "text-base [--glowyx-wheel-picker-row:var(--glowyx-wheel-picker-row-height,2.75rem)]",
};

/**
 * Holds one WheelPickerColumn beside the other, with the band that all their middle rows stand on.
 * Name it with an `aria-label`.
 */
export const WheelPicker = forwardRef<HTMLDivElement, WheelPickerProps>(function WheelPicker(
  {
    size = "md",
    visibleItems = 5,
    disabled = false,
    readOnly = false,
    invalid = false,
    className,
    children,
    ...props
  },
  ref,
) {
  const look = useMemo(
    () => ({ size, visibleItems, disabled, readOnly, invalid }),
    [size, visibleItems, disabled, readOnly, invalid],
  );
  return (
    <LookContext.Provider value={look}>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset can't be laid out like this */}
      <div
        ref={ref}
        role="group"
        data-slot="wheel-picker"
        data-size={size}
        data-disabled={disabled ? "" : undefined}
        data-readonly={readOnly ? "" : undefined}
        data-invalid={invalid ? "" : undefined}
        className={cn(
          "relative isolate flex w-fit max-w-full justify-center px-1",
          "data-disabled:opacity-50 forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100",
          sizeClasses[size],
          className,
        )}
        {...props}
      >
        <span
          aria-hidden="true"
          data-slot="wheel-picker-band"
          className={cn(
            "absolute inset-x-0 top-1/2 -z-10 h-(--glowyx-wheel-picker-row) -translate-y-1/2 rounded-(--glowyx-wheel-picker-radius,--theme(--radius-md))",
            // The clear line is what forced colours draw when they take the fill away.
            "border border-transparent bg-muted",
            invalid &&
              "border-destructive ring-(length:--glowyx-ring-width,3px) ring-destructive/25 forced-colors:border-2 forced-colors:border-dashed",
          )}
        />
        {children}
      </div>
    </LookContext.Provider>
  );
});

type WheelPickerValue = string | number;

export interface WheelPickerItem<Value extends WheelPickerValue = WheelPickerValue> {
  /** Its own in the column. */
  value: Value;
  /** What stands there, in one line. */
  label: string;
  /** It can't be chosen: the wheel rolls on to the nearest one that can. Default `false`. */
  disabled?: boolean | undefined;
}

export interface WheelPickerColumnOwnProps<Value extends WheelPickerValue = WheelPickerValue> {
  /** What can be chosen, from the top. */
  items: readonly WheelPickerItem<Value>[];
  /** The value of the item in the middle, when you keep it yourself. `null` is nothing chosen yet. */
  value?: Value | null | undefined;
  /** What it starts with. Default `null`. */
  defaultValue?: Value | null | undefined;
  /** Called once with the item that the column comes to rest on. */
  onValueChange?: ((value: Value) => void) | undefined;
  /** Called with each item that passes the middle on the way. */
  onValueChanging?: ((value: Value) => void) | undefined;
  /** The item it stands on, faintly, while nothing is chosen. Default the first that can be chosen. */
  startValue?: Value | undefined;
  /** Goes on with the first item after the last. Default `false`. */
  loop?: boolean | undefined;
}

export type WheelPickerColumnProps<Value extends WheelPickerValue = WheelPickerValue> =
  WheelPickerColumnOwnProps<Value> &
    Omit<HTMLAttributes<HTMLDivElement>, keyof WheelPickerColumnOwnProps | "children">;

const rowClasses = [
  "flex h-(--glowyx-wheel-picker-row) shrink-0 cursor-(--glowyx-cursor-action,pointer) snap-center flex-col items-center justify-center px-3 text-center text-muted-foreground",
  "aria-disabled:cursor-default aria-disabled:opacity-50 forced-colors:aria-disabled:text-[GrayText]",
  "data-selected:font-medium data-selected:text-foreground",
  // As wide as it would be in the middle, or the column would change its width while it rolls.
  "after:invisible after:block after:h-0 after:overflow-hidden after:font-medium after:content-[attr(data-label)]",
].join(" ");

interface RowProps {
  id: string | undefined;
  place: number;
  label: string;
  selected: boolean;
  /** It is in the middle and chosen, or about to be. */
  marked: boolean;
  disabled: boolean;
  /** One of the copies that let the column go round. */
  copy: boolean;
}

/** A row knows only itself, so that of 300 only two are drawn again when the wheel moves on. */
const Row = memo(function Row({ id, place, label, selected, marked, disabled, copy }: RowProps) {
  return (
    // biome-ignore lint/a11y/useFocusableInteractive: the column has the focus and names the option
    <div
      id={id}
      role="option"
      data-slot="wheel-picker-item"
      data-place={place}
      data-label={label}
      data-selected={marked ? "" : undefined}
      aria-selected={selected}
      aria-disabled={disabled || undefined}
      aria-hidden={copy || undefined}
      className={cn(rowClasses)}
      // A server and a browser can know a language's AM, or a month, by two names.
      suppressHydrationWarning
    >
      <span
        suppressHydrationWarning
        // "8 in" keeps its order on a page that runs from right to left.
        dir="auto"
        data-slot="wheel-picker-item-text"
        className="max-w-full truncate leading-normal"
      >
        {label}
      </span>
    </div>
  );
});

const heightClasses = {
  3: "h-[calc(var(--glowyx-wheel-picker-row)*3)]",
  5: "h-[calc(var(--glowyx-wheel-picker-row)*5)]",
};
const paddingClasses = {
  3: "py-(--glowyx-wheel-picker-row)",
  5: "py-[calc(var(--glowyx-wheel-picker-row)*2)]",
};

const mod = (value: number, by: number) => ((value % by) + by) % by;

/** How many times a column that goes round has its items. An odd number, with enough for a long roll. */
const copiesOf = (count: number) => Math.max(5, Math.ceil(150 / count) | 1);

/** The index of the nearest item that can be chosen, or -1. */
function nearestOpen(items: readonly WheelPickerItem[], from: number): number {
  for (let by = 0; by < items.length; by++) {
    for (const index of [from - by, from + by]) {
      const item = items[index];
      if (item && !item.disabled) return index;
    }
  }
  return -1;
}

const plain = (text: string) =>
  normalizeDigits(text.normalize("NFD").replace(/\p{M}/gu, "")).toLowerCase();

/** The item that typed letters or digits mean: "3" is 03, "30" is 30, "se" is September. */
function findTyped(items: readonly WheelPickerItem[], typed: string): number {
  const isOpen = (item: WheelPickerItem) => !item.disabled;
  const same = items.findIndex(
    (item) => isOpen(item) && /^\d+$/.test(typed) && Number(plain(item.label)) === Number(typed),
  );
  return same >= 0
    ? same
    : items.findIndex((item) => isOpen(item) && plain(item.label).startsWith(typed));
}

function Column<Value extends WheelPickerValue>(
  {
    items,
    value: ownValue,
    defaultValue = null,
    onValueChange,
    onValueChanging,
    startValue,
    loop = false,
    className,
    onScroll,
    onKeyDown,
    onClick,
    onBlur,
    onWheel,
    onTouchStart,
    onTouchEnd,
    onTouchCancel,
    ...props
  }: WheelPickerColumnProps<Value>,
  forwardedRef: ForwardedRef<HTMLDivElement>,
) {
  const { visibleItems, disabled, readOnly, invalid } = useContext(LookContext);
  const [value, setValue] = useControllableState<Value | null>({
    value: ownValue,
    defaultValue,
    onValueChange: (next) => next !== null && onValueChange?.(next),
  });
  const reducedMotion = useReducedMotion();
  const id = useId();

  const count = items.length;
  const copies = loop && count > 1 ? copiesOf(count) : 1;
  /** The first row of the copy in the middle, which is the one that counts. */
  const home = Math.floor(copies / 2) * count;
  const indexOf = (value: Value | null | undefined) =>
    items.findIndex((item) => item.value === value);
  const chosen = indexOf(value);
  const start = chosen >= 0 ? chosen : indexOf(startValue);
  const index = start >= 0 ? start : Math.max(0, nearestOpen(items, 0));

  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useImperativeHandle(forwardedRef, () => box.current as HTMLDivElement, []);
  /** The item in the middle while the column rolls. */
  const [passing, setPassing] = useState<number | null>(null);
  /** On the page and in its place. Until then an offset puts the chosen item in the middle. */
  const [ready, setReady] = useState(false);
  // eslint-disable-next-line -- it wants what an earlier render or an event left there
  const roll = useRef({
    /** It has left the row it rested on. */
    moving: false,
    /** The row it was sent to, or `null` when a person moves it. */
    target: null as number | null,
    held: false,
    /** A person rolls it. What rolls after a value from outside chooses nothing. */
    asked: false,
    rest: 0,
    timer: undefined as ReturnType<typeof setTimeout> | undefined,
    /** The item in the middle, as `passing`, but known before the next render. */
    at: 0,
    /** What it last stood on, to tell another value from other items. */
    seen: { value, index, home },
  }).current;
  const typed = useRef({ text: "", at: 0 });

  /** The height of a row in pixels, also while a dialog around it grows into place. */
  const rowHeight = () => {
    const row = list.current?.firstElementChild;
    return (row && Number.parseFloat(getComputedStyle(row).height)) || 36;
  };
  const placeNow = () => Math.round((box.current?.scrollTop ?? 0) / rowHeight());

  const jumpTo = (place: number) => {
    roll.rest = place;
    if (box.current) box.current.scrollTop = place * rowHeight();
  };

  const settle = useStableCallback(() => {
    clearTimeout(roll.timer);
    if (!roll.moving) return;
    if (count === 0) {
      // The items went away under it. When others come, it stands on the value again.
      roll.moving = false;
      roll.target = null;
      setPassing(null);
      return;
    }
    const place = roll.target ?? placeNow();
    const at = mod(place, count);
    const open = nearestOpen(items, at);
    if (open >= 0 && open !== at) {
      // eslint-disable-next-line -- it runs after the render, when both are there
      rollTo(place + open - at);
      return;
    }
    roll.moving = false;
    roll.target = null;
    // Back to the copy in the middle, so that there is always enough to roll on to.
    if (home + at !== placeNow()) jumpTo(home + at);
    roll.rest = home + at;
    setPassing(null);
    if (roll.asked && open >= 0 && items[at]) setValue(items[at].value);
  });

  /**
   * Browsers say it a moment later. By then the next key may have sent it on to another row. Under a held
   * key Safari says it of the roll before when the next one is more than halfway, so near isn't there yet.
   */
  const onScrollEnd = useStableCallback(() => {
    const { target } = roll;
    const top = box.current?.scrollTop ?? 0;
    if (target === null || Math.abs(top - target * rowHeight()) < 1) settle();
  });

  /**
   * A roll that hasn't moved for a while is over. Older browsers don't say so, and Safari doesn't after
   * each turn of a mouse wheel. Where one does, it has the time to speak first.
   */
  const settleSoon = () => {
    const wait = box.current && "onscrollend" in box.current ? 400 : 120;
    clearTimeout(roll.timer);
    roll.timer = setTimeout(() => {
      if (!roll.held) settle();
    }, wait);
  };

  const rollTo = (place: number) => {
    const element = box.current;
    if (!element) return;
    // A roll that was sent off hasn't moved yet, perhaps. It is called back by the next one, and only then over.
    const wasMoving = roll.moving;
    roll.moving = true;
    roll.target = place;
    roll.at = mod(place, count);
    setPassing(roll.at);
    const top = place * rowHeight();
    if (reducedMotion || typeof element.scrollTo !== "function") {
      element.scrollTop = top;
      settle();
    } else if (!wasMoving && Math.abs(element.scrollTop - top) < 1) settle();
    else {
      element.scrollTo({ top, behavior: "smooth" });
      // In a box that isn't drawn nothing scrolls, so nothing would come to rest either.
      settleSoon();
    }
  };

  /** Where the next key starts: at the row it is going to, if it is on its way. */
  const fromPlace = () => roll.target ?? (roll.moving ? placeNow() : roll.rest);

  /** Moves by the keys or by a press, or by a key that is held down. */
  const goTo = (place: number, isHeld = false) => {
    const last = copies * count - 1;
    const wanted = Math.min(Math.max(place, 0), last);
    const from = fromPlace();
    const isOff = (place: number) => items[mod(place, count)]?.disabled === true;
    const by = wanted < from ? -1 : 1;
    let to = wanted;
    // On over items that can't be chosen, and only when none comes any more, back.
    while (isOff(to) && to + by >= 0 && to + by <= last) to += by;
    if (isOff(to)) to = wanted;
    while (isOff(to) && to !== from) to -= by;
    const next = items[mod(to, count)];
    if (!next || isOff(to)) return;
    if (to !== from) onValueChanging?.(next.value);
    roll.asked = true;
    const element = box.current;
    if (isHeld && element && to !== from) {
      // Chrome begins a roll anew when it is sent on, and under a held key it would never get anywhere. So it stands
      // on the row before at once. On a wheel that goes round that is one in the middle, or it would come to an end.
      if (copies > 1) to = home + mod(to, count);
      element.scrollTop = (to - by) * rowHeight();
    }
    rollTo(to);
  };

  // On every render: it moves only when it rests on another row than the value's.
  useIsomorphicLayoutEffect(() => {
    if (!box.current || roll.moving) return;
    const { seen } = roll;
    // An owner that refuses a value gets the old one back: that rolls too. But when only the items
    // have changed, the value has another place, and nothing should be seen of it.
    const isRoll = seen.home === home && (seen.value !== value || seen.index === index);
    roll.seen = { value, index, home };
    if (!ready) {
      // Before the offset goes: with it there would be less to scroll.
      if (list.current) list.current.style.transform = "";
      jumpTo(home + index);
      setReady(true);
    } else if (roll.rest !== home + index) {
      if (isRoll) {
        roll.asked = false;
        rollTo(home + index);
      } else jumpTo(home + index);
    }
  });

  const onSize = useStableCallback(() => {
    if (!roll.moving) jumpTo(home + index);
  });
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    element.addEventListener("scrollend", onScrollEnd);
    // A wheel in a closed popover has no height, and can't be put into its place before it opens.
    const stop = observeSize(element, onSize);
    return () => {
      element.removeEventListener("scrollend", onScrollEnd);
      stop();
      clearTimeout(roll.timer);
    };
  }, [onScrollEnd, onSize, roll]);

  const byHand = () => {
    roll.target = null;
  };
  const isStill = disabled || readOnly;
  const middle = passing ?? index;

  const keys: Record<string, (from: number) => number> = {
    ArrowUp: (from) => from - 1,
    ArrowDown: (from) => from + 1,
    PageUp: (from) => from - 5,
    PageDown: (from) => from + 5,
    Home: (from) => from - mod(from, count),
    End: (from) => from - mod(from, count) + count - 1,
  };

  const type = (letter: string) => {
    const now = Date.now();
    const before = now - typed.current.at < 1000 ? typed.current.text : "";
    for (const text of [before + letter, letter]) {
      const found = findTyped(items, text);
      if (found < 0) continue;
      typed.current = { text, at: now };
      goTo(home + found);
      return;
    }
  };

  return (
    <div
      data-slot="wheel-picker-column"
      className={cn(
        "relative min-w-0 flex-auto",
        // The row that a key moves, and not the whole column, whose faded ends would fade a ring too.
        "before:pointer-events-none before:absolute before:inset-x-0 before:top-1/2 before:z-10 before:h-(--glowyx-wheel-picker-row) before:-translate-y-1/2 before:rounded-(--glowyx-wheel-picker-radius,--theme(--radius-md)) before:content-['']",
        "has-focus-visible:before:ring-(length:--glowyx-ring-width,3px) has-focus-visible:before:ring-ring",
        invalid && "has-focus-visible:before:ring-destructive",
        className,
      )}
    >
      <div
        {...props}
        ref={box}
        role="listbox"
        tabIndex={disabled ? undefined : 0}
        data-slot="wheel-picker-list"
        // Or a finger that rolls back over the first row would pull the Drawer around it.
        data-base-ui-swipe-ignore="y"
        aria-activedescendant={count > 0 ? `${id}-${middle}` : undefined}
        aria-disabled={disabled || undefined}
        aria-readonly={readOnly || undefined}
        aria-invalid={invalid || undefined}
        className={cn(
          "relative touch-pan-y select-none snap-y snap-mandatory overscroll-contain focus-visible:outline-hidden",
          "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          "[mask-image:linear-gradient(rgb(0_0_0/0.3),black_var(--glowyx-wheel-picker-row),black_calc(100%-var(--glowyx-wheel-picker-row)),rgb(0_0_0/0.3))]",
          "forced-colors:[mask-image:none] contrast-more:[mask-image:none]",
          isStill || !ready ? "overflow-y-hidden" : "overflow-y-auto",
          isStill && "[&_[role=option]]:cursor-default",
          heightClasses[visibleItems],
        )}
        onScroll={(event) => {
          onScroll?.(event);
          if (event.target !== box.current || !ready) return;
          const place = placeNow();
          if (!roll.moving && place === roll.rest) return;
          roll.moving = true;
          if (roll.target === null) {
            roll.asked = true;
            const at = mod(place, count);
            if (at !== (passing === null ? index : roll.at) && items[at]) {
              roll.at = at;
              setPassing(at);
              if (!items[at].disabled) onValueChanging?.(items[at].value);
            }
          }
          settleSoon();
        }}
        onWheel={(event) => {
          onWheel?.(event);
          byHand();
        }}
        onTouchStart={(event) => {
          onTouchStart?.(event);
          roll.held = true;
          byHand();
        }}
        onTouchEnd={(event) => {
          onTouchEnd?.(event);
          roll.held = false;
          if (roll.moving) settleSoon();
        }}
        onTouchCancel={(event) => {
          onTouchCancel?.(event);
          roll.held = false;
          if (roll.moving) settleSoon();
        }}
        onClick={(event: MouseEvent<HTMLDivElement>) => {
          onClick?.(event);
          const row = (event.target as Element).closest<HTMLElement>("[data-place]");
          if (event.defaultPrevented || isStill || !row || row.ariaDisabled === "true") return;
          goTo(Number(row.dataset.place));
        }}
        onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
          onKeyDown?.(event);
          const { key } = event;
          if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
          const isChoice = key === "Enter" || (key === " " && Date.now() - typed.current.at > 1000);
          const isLetter = key.length === 1 && key !== " ";
          if (!keys[key] && !isLetter && !(isChoice && value === null)) {
            if (key === " ") event.preventDefault();
            return;
          }
          event.preventDefault();
          if (isStill || count === 0) return;
          if (keys[key]) goTo(keys[key](fromPlace()), event.repeat);
          else if (isChoice) goTo(fromPlace());
          else type(plain(key));
        }}
        onBlur={(event: FocusEvent<HTMLDivElement>) => {
          onBlur?.(event);
          // A press on the submit button must find what the keys have chosen.
          if (roll.target === null) return;
          jumpTo(roll.target);
          settle();
        }}
      >
        <div
          ref={list}
          data-slot="wheel-picker-items"
          className={cn("flex flex-col", paddingClasses[visibleItems])}
          style={
            ready
              ? undefined
              : {
                  transform: `translateY(calc(var(--glowyx-wheel-picker-row) * ${-home - index}))`,
                }
          }
        >
          {Array.from({ length: copies }, (_, copy) =>
            items.map((item, i) => {
              const place = copy * count + i;
              const isCopy = place - i !== home;
              return (
                <Row
                  key={place}
                  id={isCopy ? undefined : `${id}-${i}`}
                  place={place}
                  label={item.label}
                  selected={i === chosen}
                  marked={i === middle && (chosen >= 0 || passing !== null)}
                  disabled={item.disabled === true}
                  copy={isCopy}
                />
              );
            }),
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * One column of a WheelPicker. Name it with an `aria-label`. `className` goes to the frame around it,
 * every other prop and `ref` to the list that scrolls.
 */
export const WheelPickerColumn = forwardRef(Column) as <
  Value extends WheelPickerValue = WheelPickerValue,
>(
  props: WheelPickerColumnProps<Value> & RefAttributes<HTMLDivElement>,
) => ReactElement;

interface WheelControlProps extends WheelPickerOwnProps {
  /** The name the value is submitted under. */
  name?: string | undefined;
  /** The id of a form that isn't around the wheel. */
  form?: string | undefined;
  /** Refuses to be left without a value. Default `false`. */
  required?: boolean | undefined;
  /** The language of names, digits and the order of the columns. Default: the DateSettingsProvider's, else the reader's. */
  locale?: Intl.LocalesArgument | undefined;
}

type DivProps = Omit<ComponentPropsWithoutRef<"div">, "children" | "defaultValue" | "onChange">;

/** A column's name, and what the Field says of all of them. */
const columnProps = ({ partProps }: Pick<UseFieldGroupReturn, "partProps">, name: string) => ({
  "aria-label": name,
  "aria-required": partProps["aria-required"],
  "data-field-group-part": "",
  // The name of the column for AM and PM has both words in it.
  suppressHydrationWarning: true,
});

/** The wheel and the form's side of it. */
const WheelControl = forwardRef<
  HTMLDivElement,
  DivProps &
    WheelPickerOwnProps & {
      slot: string;
      group: UseFieldGroupReturn;
      children: ReactNode;
    }
>(function WheelControl(
  {
    slot,
    group,
    children,
    // eslint-disable-next-line -- it is only kept out of the rest: the group knows it
    disabled: _disabled,
    // eslint-disable-next-line -- it is only kept out of the rest: the group knows it
    invalid: _invalid,
    "aria-describedby": describedBy,
    "aria-label": label,
    ...props
  },
  ref,
) {
  const { rootProps } = group;
  return (
    <WheelPicker
      ref={ref}
      {...mergeProps<"div">(rootProps, props as ComponentPropsWithoutRef<"div">)}
      data-slot={slot}
      aria-label={label}
      aria-describedby={
        [rootProps["aria-describedby"], describedBy].filter(Boolean).join(" ") || undefined
      }
      disabled={group.disabled}
      invalid={group.invalid}
    >
      {children}
      <FieldGroupInput {...group.inputProps} />
    </WheelPicker>
  );
});

const pad = (value: number, length = 2) => String(value).padStart(length, "0");
const yearOf = (date: PlainDate) => Number(date.slice(0, 4));

export interface DateWheelOwnProps extends WheelControlProps {
  /** The date, when you keep it yourself: "2026-12-24". `null` is none yet. */
  value?: PlainDate | null | undefined;
  /** What it starts with, and goes back to when the form resets. Default none. */
  defaultValue?: PlainDate | null | undefined;
  /** Called with the date when a column has come to rest on another one. */
  onValueChange?: ((value: PlainDate) => void) | undefined;
  /** The date it stands on, faintly, while none is chosen. Default today. */
  startValue?: PlainDate | undefined;
  /** The first date that can be chosen. Without it the years go back 100. */
  min?: PlainDate | null | undefined;
  /** The last date that can be chosen. Without it the years go on for 10. */
  max?: PlainDate | null | undefined;
  /** Days and months go round. Default `false`. */
  loop?: boolean | undefined;
  /** Whose today it is. Default: the reader's own. */
  timeZone?: TimeZoneId | undefined;
  /** The moment on the server, so that its HTML can stand on today. */
  now?: InstantLike | undefined;
  /** What a form says of a date outside `min` and `max`. Default "This date isn't available. Choose another." */
  outOfRangeLabel?: string | undefined;
}

export type DateWheelProps = DateWheelOwnProps & Omit<DivProps, keyof DateWheelOwnProps>;

/**
 * A date on three wheels, in the order of the reader's language. Name it with an `aria-label`, or put
 * it in a Field. Every other prop goes to the WheelPicker.
 */
export const DateWheel = forwardRef<HTMLDivElement, DateWheelProps>(function DateWheel(
  {
    value: ownValue,
    defaultValue,
    onValueChange,
    startValue,
    min,
    max,
    loop = false,
    locale: ownLocale,
    timeZone,
    now,
    name,
    form,
    required,
    outOfRangeLabel = "This date isn't available. Choose another.",
    ...props
  },
  ref,
) {
  const settings = useDateSettings({ locale: ownLocale, timeZone, now });
  const { locale } = settings;
  const today = useToday({ timeZone: settings.timeZone, now: settings.now });
  const group = useFieldGroup({
    value: ownValue,
    defaultValue,
    name,
    form,
    required,
    disabled: props.disabled,
    readOnly: props.readOnly,
    invalid: props.invalid,
    message: (value) =>
      isPlainDate(value) && clampDate(value, min, max) !== value ? outOfRangeLabel : undefined,
  });
  const chosen = isPlainDate(group.value) ? group.value : null;
  // The server doesn't know today. Any day does for that moment, as it stands there faintly.
  const at = chosen ?? clampDate(startValue ?? today ?? "2000-01-01", min, max);
  const [year, month, day] = at.split("-").map(Number) as [number, number, number];
  const around = yearOf(today ?? at);
  const firstYear = Math.max(1, Math.min(year, min ? yearOf(min) : around - 100));
  const lastYear = Math.min(9999, Math.max(year, max ? yearOf(max) : around + 10));

  const names = useMemo(() => dateFieldNames(locale), [locale]);
  const order = useMemo(
    () => dateFieldOrder(locale, "day").flatMap(({ type }) => (type === "literal" ? [] : [type])),
    [locale],
  );
  const years = useMemo(
    () =>
      Array.from({ length: Math.max(0, lastYear - firstYear) + 1 }, (_, i) => ({
        value: firstYear + i,
        label: formatDate(`${pad(firstYear + i, 4)}-01-01`, {
          locale,
          parts: { year: "numeric" },
        }),
      })),
    [firstYear, lastYear, locale],
  );
  const labels = useMemo(
    () => ({
      months: Array.from({ length: 12 }, (_, i) =>
        formatDate(`2000-${pad(i + 1)}`, { locale, parts: { month: "long" } }),
      ),
      days: Array.from({ length: 31 }, (_, i) =>
        formatDate(`2000-01-${pad(i + 1)}`, { locale, parts: { day: "numeric" } }),
      ),
    }),
    [locale],
  );

  const monthText = `${pad(year, 4)}-${pad(month)}`;
  const isOut = (first: PlainDate, last: PlainDate) =>
    Boolean((min && last < min) || (max && first > max));
  const monthDays = daysOfMonth(monthText);
  const columns: { [part: string]: { value: number; items: WheelPickerItem<number>[] } } = {
    year: { value: year, items: years },
    month: {
      value: month,
      items: labels.months.map((label, i) => {
        const month = `${pad(year, 4)}-${pad(i + 1)}`;
        return { value: i + 1, label, disabled: isOut(`${month}-01`, `${month}-31`) };
      }),
    },
    day: {
      value: day,
      // Always 31, so that the wheel rolls back from the 31st when the month gets shorter.
      items: labels.days.map((label, i) => {
        const date = monthDays[i];
        return { value: i + 1, label, disabled: !date || isOut(date, date) };
      }),
    },
  };

  const change = (part: string, to: number) => {
    const next = { year, month, day, [part]: to };
    const days = daysOfMonth(`${pad(next.year, 4)}-${pad(next.month)}`);
    const date = clampDate(days[Math.min(next.day, days.length) - 1] as PlainDate, min, max);
    if (date === chosen) return;
    group.setValue(date);
    onValueChange?.(date);
  };

  return (
    <WheelControl ref={ref} {...props} slot="date-wheel" group={group}>
      {order.map((part) => {
        const column = columns[part];
        return column ? (
          <WheelPickerColumn
            key={part}
            {...columnProps(group, names[part])}
            items={column.items}
            value={chosen ? column.value : null}
            startValue={column.value}
            loop={loop && part !== "year"}
            onValueChange={(to) => change(part, to)}
          />
        ) : null;
      })}
    </WheelControl>
  );
});

export interface TimeWheelOwnProps extends WheelControlProps {
  /** The time, when you keep it yourself: "14:30", on a clock to 24 whatever is shown. `null` is none yet. */
  value?: PlainTime | null | undefined;
  /** What it starts with, and goes back to when the form resets. Default none. */
  defaultValue?: PlainTime | null | undefined;
  /** Called with the time when a column has come to rest on another one. */
  onValueChange?: ((value: PlainTime) => void) | undefined;
  /** The time it stands on, faintly, while none is chosen. Default `"12:00"`. */
  startValue?: PlainTime | undefined;
  /** The first time that can be chosen. After `max` it means the evening before: "22:00" to "06:00" is the night. */
  min?: PlainTime | null | undefined;
  /** The last time that can be chosen. */
  max?: PlainTime | null | undefined;
  /** How many minutes lie between two rows. Default 1. */
  minuteStep?: number | undefined;
  /** A clock with AM and PM, or one to 23. Default: the locale's. */
  hourCycle?: HourCycle | undefined;
  /** Hours and minutes go round. Default `true`. */
  loop?: boolean | undefined;
  /** What a form says of a time outside `min` and `max`. Default "This time isn't available. Choose another." */
  outOfRangeLabel?: string | undefined;
}

export type TimeWheelProps = TimeWheelOwnProps & Omit<DivProps, keyof TimeWheelOwnProps>;

const minutesOf = (time: PlainTime | null | undefined) =>
  time && parseTime(time) ? timeToMinutes(time) : null;

/**
 * A time of day on two wheels, and a third for AM and PM where the reader's clock has them. Name it
 * with an `aria-label`, or put it in a Field. Every other prop goes to the WheelPicker.
 */
export const TimeWheel = forwardRef<HTMLDivElement, TimeWheelProps>(function TimeWheel(
  {
    value: ownValue,
    defaultValue,
    onValueChange,
    startValue = "12:00",
    min,
    max,
    minuteStep = 1,
    hourCycle: ownCycle,
    loop = true,
    locale: ownLocale,
    name,
    form,
    required,
    outOfRangeLabel = "This time isn't available. Choose another.",
    ...props
  },
  ref,
) {
  const { locale, hourCycle } = useDateSettings({ locale: ownLocale, hourCycle: ownCycle });
  const low = minutesOf(min) ?? 0;
  const high = minutesOf(max) ?? 1439;
  const isOpen = (minutes: number) =>
    low <= high ? minutes >= low && minutes <= high : minutes >= low || minutes <= high;
  const group = useFieldGroup({
    value: ownValue,
    defaultValue,
    name,
    form,
    required,
    disabled: props.disabled,
    readOnly: props.readOnly,
    invalid: props.invalid,
    message: (value) => {
      const minutes = minutesOf(value);
      return minutes !== null && !isOpen(minutes) ? outOfRangeLabel : undefined;
    },
  });
  const step = Math.min(Math.max(Math.trunc(minuteStep) || 1, 1), 60);
  const steps = Array.from({ length: Math.ceil(60 / step) }, (_, i) => i * step);
  const open = Array.from({ length: 24 }, (_, hour) => steps.map((m) => hour * 60 + m))
    .flat()
    .filter(isOpen);
  /** The nearest time that can be chosen, with the part that was just rolled as it is if possible. */
  const nearest = (wanted: number, keeps: (minutes: number) => boolean) => {
    const kept = open.filter(keeps);
    const away = (minutes: number) => Math.abs(minutes - wanted);
    return (kept.length > 0 ? kept : open).reduce(
      (best, one) => (away(one) < away(best) ? one : best),
      kept[0] ?? open[0] ?? wanted,
    );
  };

  const chosen = minutesOf(group.value);
  const at = chosen ?? nearest(minutesOf(startValue) ?? 720, () => true);
  const hour = Math.floor(at / 60);
  const minute = at % 60;
  const half = hour < 12 ? 0 : 1;
  const to12 = hourCycle === 12;

  const names = useMemo(() => dateFieldNames(locale), [locale]);
  const halves = useMemo(() => dayHalves(locale), [locale]);
  const order = useMemo(
    () =>
      dateFieldOrder(locale, "minute", { hourCycle, timeOnly: true }).flatMap(({ type }) =>
        type === "literal" ? [] : [type],
      ),
    [locale, hourCycle],
  );
  const write = useMemo(() => {
    const one = new Intl.NumberFormat(locale);
    const two = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2 });
    return { one: (n: number) => one.format(n), two: (n: number) => two.format(n) };
  }, [locale]);

  const hasOpen = (is: (minutes: number) => boolean) => open.some(is);
  const inHour = (hour: number) => (minutes: number) => Math.floor(minutes / 60) === hour;
  const inHalf = (half: number) => (minutes: number) => (minutes < 720 ? 0 : 1) === half;
  /** The minute that is there now as well, if it lies between two steps. */
  const minutes = steps.includes(minute) ? steps : [...steps, minute].sort((a, b) => a - b);

  const columns: { [part: string]: { value: number; items: WheelPickerItem<number>[] } } = {
    hour: {
      value: to12 ? hour % 12 : hour,
      items: Array.from({ length: to12 ? 12 : 24 }, (_, i) => ({
        value: i,
        label: to12 ? write.one(i || 12) : write.two(i),
        disabled: !hasOpen(inHour(to12 ? i + half * 12 : i)),
      })),
    },
    minute: {
      value: minute,
      items: minutes.map((m) => ({
        value: m,
        label: write.two(m),
        disabled: !isOpen(hour * 60 + m),
      })),
    },
    dayPeriod: {
      value: half,
      items: halves.map((label, i) => ({ value: i, label, disabled: !hasOpen(inHalf(i)) })),
    },
  };

  const change = (part: string, to: number) => {
    let wanted = hour * 60 + to;
    let keeps = inHour(hour);
    if (part === "hour") {
      const next = to12 ? to + half * 12 : to;
      wanted = next * 60 + minute;
      keeps = inHour(next);
    } else if (part === "dayPeriod") {
      wanted = at + (to - half) * 720;
      keeps = inHalf(to);
    }
    const next = isOpen(wanted) ? wanted : nearest(wanted, keeps);
    if (next === chosen) return;
    const time = minutesToTime(next);
    group.setValue(time);
    onValueChange?.(time);
  };

  return (
    // A clock runs from the hour to the minutes in Arabic and Hebrew too.
    <WheelControl ref={ref} dir="ltr" {...props} slot="time-wheel" group={group}>
      {order.map((part) => {
        const column = columns[part];
        return column ? (
          <WheelPickerColumn
            key={part}
            {...columnProps(group, names[part])}
            items={column.items}
            value={chosen === null ? null : column.value}
            startValue={column.value}
            loop={loop && part !== "dayPeriod"}
            onValueChange={(to) => change(part, to)}
          />
        ) : null;
      })}
    </WheelControl>
  );
});
