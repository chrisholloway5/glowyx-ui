"use client";

import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { CheckboxGroup as BaseCheckboxGroup } from "@base-ui/react/checkbox-group";
import { Field as BaseField } from "@base-ui/react/field";
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { cn } from "cn";
import { CheckIcon } from "lucide-react";
import {
  Children,
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type HTMLAttributes,
  isValidElement,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { Button } from "./button.js";
import { ScrollFade } from "./scroll-fade.js";

/** The words that the chips write themselves. */
export interface ChoiceChipsLabels {
  /** The button that shows the rest. Default "12 more". */
  more: (count: number) => string;
  /**
   * The line below the chips when there is a `max`. Default "Choose up to 3.", and "That's all 3. Take
   * one off to choose another." once so many are chosen.
   */
  max: (max: number, chosen: number) => string;
}

/** Base UI's details: the event, and `cancel()`, which leaves everything as it was. */
export type ChoiceChipsChangeDetails = BaseCheckboxGroup.ChangeEventDetails;

export interface ChoiceChipsOwnProps {
  /** How a chosen chip stands out: a coloured edge, a tint, or the full colour. Default `"outline"`. */
  variant?: "outline" | "soft" | "solid" | undefined;
  /** Chips of 28, 32 or 40px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Round ends, or soft corners. Default `"pill"`. */
  shape?: "pill" | "rounded" | undefined;
  /**
   * What happens to chips that have no room in the row: they go on below it, the row scrolls, or only
   * the first `limit` show, with a button for the rest. Default `"wrap"`.
   */
  overflow?: "wrap" | "scroll" | "more" | undefined;
  /** With `overflow="more"`: how many chips show at first. A chosen one always does. Default `8`. */
  limit?: number | undefined;
  /** The name in the form's data. A Field's name wins. */
  name?: string | undefined;
  /** Holds the form back until something is chosen. Default `false`. */
  required?: boolean | undefined;
  /** Takes all chips out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** Shows what was chosen. It can be focused and is submitted, but not changed. Default `false`. */
  readOnly?: boolean | undefined;
  /** The language of the counts. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for another language. */
  labels?: Partial<ChoiceChipsLabels> | undefined;
  /** The chips. With `overflow="more"` they are its direct children. */
  children?: ReactNode | undefined;
}

/** One choice. */
export interface ChoiceChipsSingleProps {
  multiple?: false | undefined;
  /** The value of the chosen chip, `null` for none, when you control it. */
  value?: string | null | undefined;
  /** The value at the start, and after a form's reset. Default `null`. */
  defaultValue?: string | null | undefined;
  /** Runs with the value of the chosen chip, and with `null` when it is taken off. */
  onValueChange?: ((value: string | null, details: ChoiceChipsChangeDetails) => void) | undefined;
  /** Lets a press on the chosen chip take it off again. Default `false`. */
  clearable?: boolean | undefined;
  max?: never | undefined;
}

/** Several. */
export interface ChoiceChipsMultipleProps {
  /** Whether several can be chosen. Default `false`. */
  multiple: true;
  /** The values of the chosen chips, when you control them. */
  value?: readonly string[] | undefined;
  /** The values at the start, and after a form's reset. Default none. */
  defaultValue?: readonly string[] | undefined;
  /** Runs with the values of all chosen chips. */
  onValueChange?: ((value: string[], details: ChoiceChipsChangeDetails) => void) | undefined;
  clearable?: never | undefined;
  /** The most that can be chosen. The other chips are disabled then, and a line below says why. */
  max?: number | undefined;
}

export type ChoiceChipsProps = Omit<
  ComponentPropsWithoutRef<"div">,
  keyof ChoiceChipsOwnProps | keyof ChoiceChipsMultipleProps | "onChange"
> &
  ChoiceChipsOwnProps &
  (ChoiceChipsSingleProps | ChoiceChipsMultipleProps);

interface Group {
  variant: "outline" | "soft" | "solid";
  size: "sm" | "md" | "lg";
  shape: "pill" | "rounded";
  /** Whether the chips are radio buttons. */
  radio: boolean;
  /** The rest is for checkboxes: radio buttons have it from their group. */
  name?: string | undefined;
  required?: boolean | undefined;
  readOnly?: boolean | undefined;
  /** The chosen values, once no other may join them. */
  full?: readonly string[] | undefined;
  locale: Intl.LocalesArgument;
}

const GroupContext = createContext<Group>({
  variant: "outline",
  size: "md",
  shape: "pill",
  radio: false,
  locale: "en-US",
});

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;
const none: readonly string[] = [];
const sameItems = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((item) => b.includes(item));
const slot = "[data-slot=choice-chip]";

const defaultLabels: ChoiceChipsLabels = {
  more: (count) => `${count} more`,
  max: (max, chosen) =>
    chosen < max ? `Choose up to ${max}.` : `That's all ${max}. Take one off to choose another.`,
};

/**
 * Short options as chips, to choose one or several. Real radio buttons or checkboxes underneath: name
 * the group with a FieldLabel or an `aria-label`.
 */
export const ChoiceChips = forwardRef<HTMLDivElement, ChoiceChipsProps>(function ChoiceChips(
  {
    variant = "outline",
    size = "md",
    shape = "pill",
    overflow = "wrap",
    limit = 8,
    name,
    required = false,
    disabled = false,
    readOnly = false,
    locale,
    labels,
    multiple = false,
    value,
    defaultValue,
    onValueChange,
    clearable = false,
    max = Number.POSITIVE_INFINITY,
    className,
    children,
    "aria-describedby": describedBy,
    ...props
  },
  forwardedRef,
) {
  const words = { ...defaultLabels, ...labels };
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(forwardedRef, () => root.current as HTMLDivElement, []);
  const { key, ref } = useFormReset(root);
  // One or several: inside it is a list.
  const listOf = (given: string | readonly string[] | null) =>
    given === null ? none : typeof given === "string" ? [given] : given;
  const [current, setCurrent] = useResetValue(
    key,
    value === undefined ? undefined : listOf(value),
    listOf(defaultValue ?? null),
    sameItems,
  );
  const language = useFormatLocale(locale);
  const hintId = useId();
  const { announce, region } = useAnnounce();

  const change = (next: readonly string[], details: ChoiceChipsChangeDetails) => {
    // Several may be chosen one after the other, and of one only the last counts.
    const chosen = multiple ? [...next] : next.filter((each) => !current.includes(each)).slice(-1);
    const report = onValueChange as
      | ((value: string | string[] | null, details: ChoiceChipsChangeDetails) => void)
      | undefined;
    report?.(multiple ? chosen : (chosen[0] ?? null), details);
    if (details.isCanceled) return;
    setCurrent(chosen);
    if (chosen.length >= max && chosen.length > current.length)
      announce(words.max(max, chosen.length));
  };

  // What has shown because it was chosen stays, or it would vanish under the finger that takes it off.
  const [kept, setKept] = useState(current);
  if (current.some((each) => !kept.includes(each))) setKept([...new Set([...kept, ...current])]);
  const [open, setOpen] = useState(false);
  let shown: ReactNode = children;
  let hidden: string[] = [];
  if (overflow === "more" && !open) {
    const chips = Children.toArray(children);
    const nameOf = (chip: ReactNode) =>
      isValidElement<{ value?: string }>(chip) ? (chip.props.value ?? "") : "";
    const isLate = (chip: ReactNode, index: number) =>
      index >= limit && !kept.includes(nameOf(chip)) && !current.includes(nameOf(chip));
    const late = chips.filter(isLate);
    // A button in the place of one chip saves nothing.
    if (late.length > 1) {
      hidden = late.map(nameOf);
      shown = chips.filter((chip, index) => !isLate(chip, index));
    }
  }
  /** The first of those that the button has brought. */
  const next = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!open || next.current === undefined) return;
    const chips = root.current?.querySelectorAll<HTMLElement>(slot) ?? [];
    [...chips].find((chip) => chip.dataset.value === next.current)?.focus();
    next.current = undefined;
  }, [open]);

  // In a row that scrolls, a chosen chip is in view: the only one always, the first of several at the
  // start. By hand, as scrollIntoView moves the page too.
  const follow = multiple ? "" : current[0];
  // biome-ignore lint/correctness/useExhaustiveDependencies: each time another chip is chosen
  useEffect(() => {
    const row = root.current?.querySelector("[data-slot=choice-chips-row]");
    const chip = row?.querySelector(`${slot}[data-checked]`);
    if (overflow !== "scroll" || !row || !chip) return;
    const view = row.getBoundingClientRect();
    const { left, right } = chip.getBoundingClientRect();
    // Clear of the edge that fades, which grows with the text.
    const clear = 2 * Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 32;
    if (left < view.left + clear) row.scrollLeft -= view.left + clear - left;
    else if (right > view.right - clear) row.scrollLeft += right - view.right + clear;
  }, [follow, overflow]);

  const radio = !multiple && !clearable;
  const group = useMemo(
    () => ({
      variant,
      size,
      shape,
      radio,
      name,
      // The browser asks for each required checkbox by itself, and here one of them will do.
      required: required && current.length === 0,
      readOnly,
      full: multiple && current.length >= max ? current : undefined,
      locale: language,
    }),
    [variant, size, shape, radio, name, required, readOnly, multiple, current, max, language],
  );

  const hasMax = multiple && Number.isFinite(max);
  const rowProps = {
    "data-slot": "choice-chips-row",
    className: cn(
      "flex min-w-0",
      size === "sm"
        ? "gap-(--glowyx-choice-chips-gap,--spacing(1.5))"
        : "gap-(--glowyx-choice-chips-gap,--spacing(2))",
      overflow === "scroll"
        ? // The room keeps the ring of a chip from being cut off.
          "-m-1.5 p-1.5 [scrollbar-width:none] pointer-coarse:snap-x pointer-coarse:snap-proximity [&::-webkit-scrollbar]:hidden"
        : "flex-wrap",
    ),
    children: (
      <>
        {shown}
        {hidden.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            data-slot="choice-chips-more"
            aria-expanded={false}
            className={cn("h-auto text-muted-foreground", chipSizes[size].box, shapes[shape][size])}
            onClick={() => {
              next.current = hidden[0];
              setOpen(true);
            }}
          >
            {words.more(hidden.length)}
          </Button>
        )}
      </>
    ),
  };
  const shared = {
    ...props,
    ref,
    "data-slot": "choice-chips",
    "data-variant": variant,
    "data-size": size,
    className: cn(
      "relative flex w-full min-w-0 flex-col gap-2 [--glowyx-choice-chips-line:var(--input)]",
      "aria-invalid:[--glowyx-choice-chips-line:var(--destructive)] data-invalid:[--glowyx-choice-chips-line:var(--destructive)]",
      // Forced colours paint over the red.
      "forced-colors:aria-invalid:outline-2 forced-colors:aria-invalid:outline-dashed forced-colors:aria-invalid:outline-offset-4",
      "forced-colors:data-invalid:outline-2 forced-colors:data-invalid:outline-dashed forced-colors:data-invalid:outline-offset-4",
      className,
    ),
    "aria-describedby": [describedBy, hasMax && hintId].filter(Boolean).join(" ") || undefined,
    disabled,
    // Base UI knows the Field's label and whether the Field is disabled.
    render: (own: HTMLAttributes<HTMLDivElement>, state: { disabled: boolean }) => (
      <div {...own}>
        {overflow === "scroll" ? (
          <ScrollFade
            axis="x"
            size={6}
            {...rowProps}
            // With no chip to focus, the row itself is a Tab stop, to be scrolled by the keys.
            {...(state.disabled && {
              "aria-label": own["aria-label"],
              "aria-labelledby": own["aria-labelledby"],
            })}
          />
        ) : (
          <div {...rowProps} />
        )}
        {hasMax && (
          <p id={hintId} data-slot="choice-chips-hint" className="text-muted-foreground text-xs">
            {words.max(max, current.length)}
          </p>
        )}
        {region}
      </div>
    ),
  };

  return (
    <GroupContext.Provider value={group}>
      {radio ? (
        <BaseRadioGroup<string | null>
          {...shared}
          name={name}
          required={required}
          readOnly={readOnly}
          value={current[0] ?? null}
          onValueChange={(next, details) => change(listOf(next), details)}
        />
      ) : (
        <BaseCheckboxGroup {...shared} value={current as string[]} onValueChange={change} />
      )}
    </GroupContext.Provider>
  );
});

/**
 * A chip is as wide chosen as not, so that no row breaks elsewhere under the finger. With an icon the
 * tick takes its place. Without one there is room at both ends: the tick stands in that at the start,
 * and the text moves on by half of what it needs.
 */
const chipSizes = {
  sm: {
    box: "min-h-7 px-4 py-1 text-[0.8125rem] after:-inset-y-0.5 [--glowyx-choice-chips-shift:0.5rem]",
    icon: "ps-2.5 pe-3 gap-1 [--glowyx-choice-chips-shift:0rem]",
    tick: "size-3 start-2",
    picture: "size-3.5 [&_svg]:size-3.5",
  },
  md: {
    box: "min-h-8 px-5 py-1 text-sm [--glowyx-choice-chips-shift:0.5625rem]",
    icon: "ps-3 pe-4 gap-1.5 [--glowyx-choice-chips-shift:0rem]",
    tick: "size-3.5 start-2.5",
    picture: "size-4 [&_svg]:size-4",
  },
  lg: {
    box: "min-h-10 px-6 py-1.5 text-base [--glowyx-choice-chips-shift:0.625rem]",
    icon: "ps-4 pe-5 gap-2 [--glowyx-choice-chips-shift:0rem]",
    tick: "size-4 start-3",
    picture: "size-5 [&_svg]:size-5",
  },
};

/** Half of its height, so that a chip of two lines isn't an egg. */
const shapes = {
  pill: {
    sm: "rounded-(--glowyx-choice-chips-radius,0.875rem)",
    md: "rounded-(--glowyx-choice-chips-radius,--theme(--radius-2xl))",
    lg: "rounded-(--glowyx-choice-chips-radius,1.25rem)",
  },
  rounded: {
    sm: "rounded-(--glowyx-choice-chips-radius,min(calc(var(--radius)/2),0.375rem))",
    md: "rounded-(--glowyx-choice-chips-radius,min(calc(var(--radius)/2),0.5rem))",
    lg: "rounded-(--glowyx-choice-chips-radius,min(calc(var(--radius)/2),0.625rem))",
  },
};

const looks = {
  outline: [
    "border-(color:--glowyx-choice-chips-line) bg-background",
    "[@media(hover:hover)]:not-data-checked:not-data-disabled:not-data-readonly:hover:bg-muted",
    "data-checked:border-(color:--glowyx-choice-chips-fill,--theme(--color-primary)) data-checked:bg-[color-mix(in_oklab,var(--glowyx-choice-chips-fill,var(--primary))_8%,var(--background))]",
    "data-checked:shadow-[0_0_0.875rem_color-mix(in_oklab,var(--glowyx-choice-chips-fill,var(--primary))_calc(var(--glow-dark,0)*24%),transparent)]",
  ].join(" "),
  soft: [
    "border-transparent bg-muted [[data-invalid]_&]:border-destructive [[aria-invalid=true]_&]:border-destructive",
    "[@media(hover:hover)]:not-data-checked:not-data-disabled:not-data-readonly:hover:bg-[color-mix(in_oklab,var(--muted)_92%,var(--foreground))]",
    "data-checked:bg-[color-mix(in_oklab,var(--glowyx-choice-chips-fill,var(--primary))_calc(14%+10%*var(--glow-dark,0)),var(--background))]",
  ].join(" "),
  solid: [
    "border-(color:--glowyx-choice-chips-line) bg-background",
    "[@media(hover:hover)]:not-data-checked:not-data-disabled:not-data-readonly:hover:bg-muted",
    "data-checked:border-(color:--glowyx-choice-chips-fill,--theme(--color-primary)) data-checked:bg-(--glowyx-choice-chips-fill,--theme(--color-primary)) data-checked:text-primary-foreground data-checked:[--glowyx-choice-chips-count:currentColor]",
  ].join(" "),
};

const chipClasses = [
  "relative isolate inline-flex min-w-0 max-w-full cursor-(--glowyx-cursor-action,pointer) select-none items-center border font-medium text-foreground leading-tight",
  "[--glowyx-choice-chips-on:0] data-checked:[--glowyx-choice-chips-on:1]",
  "transition-[color,background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
  "data-checked:[print-color-adjust:exact] data-readonly:cursor-default",
  "data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50",
  // Forced colours paint over the fill, so the chosen one is drawn as a selection.
  "data-checked:forced-color-adjust-none forced-colors:data-checked:border-[Highlight] forced-colors:data-checked:bg-[Highlight] forced-colors:data-checked:text-[HighlightText] forced-colors:data-checked:[--glowyx-choice-chips-count:currentColor] forced-colors:data-checked:focus-visible:outline-[CanvasText]",
  "forced-colors:data-disabled:border-[GrayText] forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100",
  "forced-colors:data-checked:data-disabled:bg-[GrayText] forced-colors:data-checked:data-disabled:text-[Canvas]",
].join(" ");

/** Moves with the state, which the chip has in a variable: 0, or 1 when it is chosen. */
const tickClasses =
  "pointer-events-none absolute opacity-(--glowyx-choice-chips-on) transition-opacity duration-120 motion-reduce:transition-none [&_path]:transition-[stroke-dashoffset] [&_path]:duration-120 [&_path]:ease-out [&_path]:[stroke-dasharray:24px] [&_path]:[stroke-dashoffset:calc((1_-_var(--glowyx-choice-chips-on))*24px)] motion-reduce:[&_path]:transition-none";
const shiftClasses =
  "[translate:calc(var(--glowyx-choice-chips-on)*var(--glowyx-choice-chips-shift))] rtl:[translate:calc(var(--glowyx-choice-chips-on)*var(--glowyx-choice-chips-shift)*-1)] transition-[translate] duration-120 ease-out motion-reduce:transition-none";

export interface ChoiceChipOwnProps {
  /** What is chosen with it. */
  value: string;
  /** How many there are, such as results of a filter. `0` dims the chip, which still works. */
  count?: number | undefined;
  /** An icon before the text. The tick takes its place once the chip is chosen. */
  icon?: ReactNode | undefined;
  /** Takes it out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** The text: one to three words. */
  children?: ReactNode | undefined;
}

export type ChoiceChipProps = ChoiceChipOwnProps &
  Omit<ComponentPropsWithoutRef<"span">, keyof ChoiceChipOwnProps>;

/** One of the options. */
export const ChoiceChip = forwardRef<HTMLElement, ChoiceChipProps>(function ChoiceChip(
  { value, count, icon, disabled = false, className, children, ...props },
  ref,
) {
  const { variant, size, shape, radio, name, required, readOnly, full, locale } =
    useContext(GroupContext);
  const sizes = chipSizes[size];
  const written = count === undefined ? undefined : new Intl.NumberFormat(locale).format(count);
  const hasIcon = icon !== undefined && icon !== null;
  const tick = (place: string) => (
    <CheckIcon
      aria-hidden="true"
      data-slot="choice-chip-tick"
      strokeWidth={2.5}
      className={cn(tickClasses, place)}
    />
  );
  const shared = {
    ...props,
    ref,
    value,
    "data-slot": "choice-chip",
    "data-value": value,
    disabled: disabled || (full !== undefined && !full.includes(value)),
    className: cn(
      chipClasses,
      sizes.box,
      hasIcon && sizes.icon,
      // 28px are drawn, and a finger has 32.
      size === "sm" && "after:absolute after:inset-x-0 after:content-['']",
      shapes[shape][size],
      looks[variant],
      count === 0 && "not-data-checked:text-muted-foreground",
      "[[data-slot=choice-chips-row][data-axis]>&]:shrink-0 [[data-slot=choice-chips-row][data-axis]>&]:snap-center",
      className,
    ),
    children: (
      <>
        {hasIcon ? (
          <span
            aria-hidden="true"
            data-slot="choice-chip-icon"
            className={cn("relative flex shrink-0 items-center justify-center", sizes.picture)}
          >
            <span
              data-slot="choice-chip-picture"
              className="flex opacity-[calc(1_-_var(--glowyx-choice-chips-on))] transition-opacity duration-120 motion-reduce:transition-none"
            >
              {icon}
            </span>
            {tick("inset-0")}
          </span>
        ) : (
          tick(cn("inset-y-0 my-auto", sizes.tick))
        )}
        <span
          data-slot="choice-chip-text"
          className={cn("flex min-w-0 items-baseline gap-1.5", shiftClasses)}
        >
          <span data-slot="choice-chip-label" className="min-w-0 wrap-anywhere">
            {children}
            {/* In one piece with its comma, or screen readers run the two together. */}
            {written !== undefined && (
              <span data-slot="choice-chip-hidden" className="sr-only" suppressHydrationWarning>
                {`, ${written}`}
              </span>
            )}
          </span>
          {written !== undefined && (
            <span
              aria-hidden="true"
              data-slot="choice-chip-count"
              className="font-normal text-(color:--glowyx-choice-chips-count,var(--muted-foreground)) tabular-nums"
              suppressHydrationWarning
            >
              {written}
            </span>
          )}
        </span>
      </>
    ),
  };
  // In a Field, Base UI gives every radio and checkbox the Field's own label and hint. These stay with
  // the group, and a chip is named by what is in it.
  const names = {
    "aria-labelledby": props["aria-labelledby"],
    "aria-describedby": props["aria-describedby"],
  };
  return radio ? (
    <BaseField.Root render={contentsOnly}>
      <BaseRadio.Root {...shared} />
    </BaseField.Root>
  ) : (
    <BaseCheckbox.Root
      {...shared}
      name={name}
      required={required}
      readOnly={readOnly}
      render={(own) => <span {...own} {...names} />}
    />
  );
});
