"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { cn } from "cn";
import {
  type CSSProperties,
  forwardRef,
  type MouseEvent,
  type ReactNode,
  useId,
  useImperativeHandle,
  useRef,
} from "react";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useTimeout } from "../../hooks/use-timeout.js";
import { mergeClassName } from "../../lib/merge-class-name.js";

/** A number of the scale, `"none"` for no opinion, and `null` while nobody has answered. */
export type OpinionScaleValue = number | "none" | null;

/** A step that a word stands for. */
export interface OpinionScalePoint {
  value: number;
  label: string;
}

/** Whether a step was chosen or the answer taken back, the event, and a way to stop it. */
export interface OpinionScaleChangeDetails {
  reason: "choose" | "clear";
  event: Event;
  /** Keeps the answer as it was. */
  cancel: () => void;
}

export interface OpinionScaleOwnProps {
  /** The first number. Default `0`. */
  min?: number | undefined;
  /** The last number. Default `10`. */
  max?: number | undefined;
  /** Words in place of the numbers, each with the number it stands for. Best are five, or seven. */
  points?: readonly OpinionScalePoint[] | undefined;
  /** The answer, when you control it: `null` while there is none, `"none"` for no opinion. */
  value?: OpinionScaleValue | undefined;
  /** The answer at the start, and after a form's reset. Default `null`. */
  defaultValue?: OpinionScaleValue | undefined;
  /** Runs with the new answer, and with `null` when it is taken back. */
  onValueChange?:
    | ((value: OpinionScaleValue, details: OpinionScaleChangeDetails) => void)
    | undefined;
  /** What the first number means, such as "Not likely". It stands below it. */
  startLabel?: string | undefined;
  /** What the last number means. */
  endLabel?: string | undefined;
  /** What the number in the middle means. */
  centerLabel?: string | undefined;
  /**
   * The colour of the chosen step. `"sentiment"` goes from red over yellow to green, and shows only
   * on the step that is chosen or under the pointer, since a coloured scale leads the answer. Default
   * `"primary"`.
   */
  tone?: "primary" | "neutral" | "sentiment" | undefined;
  /** Boxes, circles, or dots on a line. Words have no room in circles. Default `"box"`. */
  shape?: "box" | "circle" | "line" | undefined;
  /** Steps of 36, 40 or 48px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /**
   * For words: side by side, or one below the other. `"auto"` puts them side by side where the scale
   * has room. Numbers always stand side by side. Default `"auto"`.
   */
  orientation?: "auto" | "horizontal" | "vertical" | undefined;
  /** Adds an answer for people who have no opinion. Default `false`. */
  allowNone?: boolean | undefined;
  /** The words of that answer. Default `"No opinion"`. */
  noneLabel?: string | undefined;
  /** Lets people take the answer back, by a press on the chosen step or with Backspace. Default `false`. */
  clearable?: boolean | undefined;
}

export type OpinionScaleProps = Omit<
  BaseRadioGroup.Props<OpinionScaleValue>,
  keyof OpinionScaleOwnProps | "children"
> &
  OpinionScaleOwnProps;

/** How long a 1 waits for the 0 of a 10, in milliseconds. */
const SECOND_DIGIT = 700;

const fills = {
  primary:
    "[--glowyx-opinion-scale-fill:--theme(--color-primary)] [--glowyx-opinion-scale-on:--theme(--color-primary-foreground)] [--glowyx-opinion-scale-edge:--theme(--color-primary)]",
  neutral:
    "[--glowyx-opinion-scale-fill:--theme(--color-foreground)] [--glowyx-opinion-scale-on:--theme(--color-background)] [--glowyx-opinion-scale-edge:--theme(--color-foreground)]",
  low: "[--glowyx-opinion-scale-fill:--theme(--color-destructive)] [--glowyx-opinion-scale-on:--theme(--color-destructive-foreground)] [--glowyx-opinion-scale-edge:--theme(--color-destructive)]",
  // Yellow alone can't be told from a white page, so its edge is darker there.
  middle:
    "[--glowyx-opinion-scale-fill:--theme(--color-warning)] [--glowyx-opinion-scale-on:--theme(--color-warning-foreground)] [--glowyx-opinion-scale-edge:color-mix(in_oklab,--theme(--color-warning)_calc(65%_+_35%_*_var(--glow-dark,0)),--theme(--color-warning-foreground))]",
  high: "[--glowyx-opinion-scale-fill:--theme(--color-success)] [--glowyx-opinion-scale-on:--theme(--color-success-foreground)] [--glowyx-opinion-scale-edge:--theme(--color-success)]",
};

/** The colour of the step at `place`, from 0 for the first to 1 for the last. */
function fillOf(tone: "primary" | "neutral" | "sentiment", place: number) {
  if (tone !== "sentiment") return fills[tone];
  return place < 1 / 3 ? fills.low : place > 2 / 3 ? fills.high : fills.middle;
}

const chosen = [
  "data-checked:border-(color:--glowyx-opinion-scale-edge) data-checked:bg-(--glowyx-opinion-scale-fill) data-checked:text-(color:--glowyx-opinion-scale-on)",
  "data-checked:[print-color-adjust:exact]",
  // In the dark, what is chosen gives a little light.
  "data-checked:shadow-[0_0_1rem_color-mix(in_oklab,var(--glowyx-opinion-scale-fill)_calc(var(--glow-dark,0)*45%),transparent)]",
  "data-checked:forced-color-adjust-none forced-colors:data-checked:border-[Highlight] forced-colors:data-checked:bg-[Highlight] forced-colors:data-checked:text-[HighlightText] forced-colors:data-checked:focus-visible:outline-[CanvasText]",
  "forced-colors:data-checked:data-disabled:border-[GrayText] forced-colors:data-checked:data-disabled:bg-[GrayText] forced-colors:data-checked:data-disabled:text-[Canvas]",
];

/** A step that is a box or a circle. */
const boxClasses = [
  "border border-(color:--glowyx-opinion-scale-line) bg-background",
  "[@media(hover:hover)]:not-data-checked:not-data-disabled:not-data-readonly:hover:border-(color:--glowyx-opinion-scale-hover-line,var(--glowyx-opinion-scale-line))",
  "[@media(hover:hover)]:not-data-checked:not-data-disabled:not-data-readonly:hover:bg-(--glowyx-opinion-scale-hover,var(--muted))",
  "not-data-checked:data-readonly:bg-muted",
  // Over its neighbours, which stand close.
  "focus-visible:z-10 focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
  "forced-colors:data-disabled:border-[GrayText]",
  ...chosen,
];

const heights = { sm: "min-h-9", md: "min-h-10", lg: "min-h-12" };
const circles = { sm: "max-w-9", md: "max-w-10", lg: "max-w-12" };
const texts = { sm: "text-[0.8125rem]", md: "text-sm", lg: "text-base" };
const corner = "rounded-(--glowyx-opinion-scale-radius,min(calc(var(--radius)/2),0.625rem))";

/** The dot of a step on a line. */
const dotClasses = [
  "relative size-4 shrink-0 rounded-full border border-(color:--glowyx-opinion-scale-line) bg-background transition-[background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
  "[@media(hover:hover)]:[[role=radio]:hover:not([data-checked],[data-disabled],[data-readonly])>&]:bg-muted",
  "[@media(hover:hover)]:[[role=radio]:hover:not([data-checked],[data-disabled],[data-readonly])>&]:border-foreground",
  "[[role=radio]:focus-visible>&]:ring-(length:--glowyx-ring-width,3px) [[role=radio]:focus-visible>&]:ring-ring [[role=radio]:focus-visible>&]:ring-offset-[length:var(--glowyx-ring-offset,2px)] [[role=radio]:focus-visible>&]:ring-offset-background",
  "forced-colors:[[role=radio]:focus-visible>&]:outline-2 forced-colors:[[role=radio]:focus-visible>&]:outline-offset-2",
  "[[data-checked]>&]:border-(color:--glowyx-opinion-scale-edge) [[data-checked]>&]:bg-(--glowyx-opinion-scale-fill) [[data-checked]>&]:[print-color-adjust:exact]",
  // The ring inside tells it from an empty one in print and to people who see no colours.
  "[[data-checked]>&]:inset-ring-(length:--glowyx-ring-width,3px) [[data-checked]>&]:inset-ring-background",
  "[[data-checked]>&]:shadow-[0_0_1rem_color-mix(in_oklab,var(--glowyx-opinion-scale-fill)_calc(var(--glow-dark,0)*60%),transparent)]",
  "forced-colors:[[data-checked]>&]:bg-[Highlight] forced-colors:[[data-disabled]>&]:border-[GrayText] forced-colors:[[data-checked][data-disabled]>&]:bg-[GrayText]",
];

/** The line behind the dots, a piece for each step. It ends at the first dot and at the last. */
const rail =
  "before:absolute before:-z-10 before:bg-(--glowyx-opinion-scale-line) before:content-[''] forced-colors:before:bg-[CanvasText]";
const railAcross =
  "before:-inset-x-[calc(var(--glowyx-opinion-scale-gap)/2)] before:bottom-[calc(0.625rem_-_0.5px)] before:h-px data-first:before:start-1/2 data-last:before:end-1/2";
const railDown =
  "before:inset-y-0 before:start-[calc(0.625rem_-_0.5px)] before:w-px data-first:before:top-1/2 data-last:before:bottom-1/2";

/** Words: one below the other, side by side, or side by side from a width of the scale on. */
const wordLayouts = {
  vertical: { list: "grid-cols-1", box: "", line: railDown },
  horizontal: {
    list: "auto-cols-[minmax(0,1fr)] grid-flow-col",
    box: "justify-center px-1.5 text-center",
    line: `${railAcross} flex-col-reverse justify-start px-1 pt-0 pb-0.5 text-center`,
  },
  /** Up to five. */
  few: {
    list: "@lg:auto-cols-[minmax(0,1fr)] @lg:grid-flow-col",
    box: "@lg:justify-center @lg:px-1.5 @lg:text-center",
    line: "@max-lg:before:inset-y-0 @max-lg:before:start-[calc(0.625rem_-_0.5px)] @max-lg:before:w-px @max-lg:data-first:before:top-1/2 @max-lg:data-last:before:bottom-1/2 @lg:flex-col-reverse @lg:justify-start @lg:px-1 @lg:pt-0 @lg:pb-0.5 @lg:text-center @lg:before:-inset-x-[calc(var(--glowyx-opinion-scale-gap)/2)] @lg:before:bottom-[calc(0.625rem_-_0.5px)] @lg:before:h-px @lg:data-first:before:start-1/2 @lg:data-last:before:end-1/2",
  },
  many: {
    list: "@2xl:auto-cols-[minmax(0,1fr)] @2xl:grid-flow-col",
    box: "@2xl:justify-center @2xl:px-1.5 @2xl:text-center",
    line: "@max-2xl:before:inset-y-0 @max-2xl:before:start-[calc(0.625rem_-_0.5px)] @max-2xl:before:w-px @max-2xl:data-first:before:top-1/2 @max-2xl:data-last:before:bottom-1/2 @2xl:flex-col-reverse @2xl:justify-start @2xl:px-1 @2xl:pt-0 @2xl:pb-0.5 @2xl:text-center @2xl:before:-inset-x-[calc(var(--glowyx-opinion-scale-gap)/2)] @2xl:before:bottom-[calc(0.625rem_-_0.5px)] @2xl:before:h-px @2xl:data-first:before:start-1/2 @2xl:data-last:before:end-1/2",
  },
};

/** The most room a step takes, in rem. A circle takes its own, so that the words end where the last one does. */
const widest = {
  box: { sm: 3.5, md: 3.5, lg: 4 },
  circle: { sm: 2.625, md: 2.875, lg: 3.375 },
  line: { sm: 4, md: 4, lg: 4 },
};

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

/**
 * Asks for an opinion on a scale, from 0 to 10 or in words. A radio group underneath: name it with a
 * FieldLabel or an `aria-label`. Nothing is chosen at the start.
 */
export const OpinionScale = forwardRef<HTMLDivElement, OpinionScaleProps>(function OpinionScale(
  {
    min = 0,
    max = 10,
    points,
    value,
    defaultValue = null,
    onValueChange,
    startLabel,
    endLabel,
    centerLabel,
    tone = "primary",
    shape: shapeProp = "box",
    size = "md",
    orientation = "auto",
    allowNone = false,
    noneLabel = "No opinion",
    clearable = false,
    disabled,
    readOnly,
    className,
    style,
    onKeyDownCapture,
    onBlur,
    ...props
  },
  forwardedRef,
) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(forwardedRef, () => root.current as HTMLDivElement, []);
  const { key, ref } = useFormReset(root);
  const [current, setCurrent] = useResetValue<OpinionScaleValue>(key, value, defaultValue);
  const fixed = disabled || readOnly;
  const shape = points && shapeProp === "circle" ? "box" : shapeProp;
  const steps: { value: number; label?: string }[] = points
    ? [...points]
    : Array.from({ length: Math.max(0, Math.floor(max - min)) + 1 }, (_, i) => ({
        value: min + i,
      }));
  const middle = steps.length % 2 === 1 ? (steps.length - 1) / 2 : -1;
  const lastStep = steps.length - 1;

  const change = (
    next: OpinionScaleValue,
    reason: OpinionScaleChangeDetails["reason"],
    event: Event,
    stop?: () => void,
  ) => {
    let stopped = false;
    const cancel = () => {
      stopped = true;
      stop?.();
    };
    onValueChange?.(next, { reason, event, cancel });
    if (!stopped) setCurrent(next);
  };

  const radioOf = (step: number) =>
    root.current?.querySelector<HTMLElement>(
      `[data-slot=opinion-scale-step][data-value="${step}"]`,
    );
  /** The digits so far, while another may follow. */
  const typed = useRef("");
  const flush = () => {
    const digits = typed.current;
    typed.current = "";
    wait.clear();
    if (digits && steps.some((step) => String(step.value) === digits))
      radioOf(Number(digits))?.click();
  };
  const wait = useTimeout(flush, null);
  const typeDigit = (digit: string) => {
    const begins = (digits: string) => steps.filter((step) => `${step.value}`.startsWith(digits));
    // A digit that goes with none before it begins anew.
    const digits = begins(typed.current + digit).length > 0 ? typed.current + digit : digit;
    const found = begins(digits);
    if (found.length === 0) return;
    typed.current = digits;
    radioOf(Number(digits))?.focus();
    if (found.length === 1 && String(found[0]?.value) === digits) flush();
    else wait.start(SECOND_DIGIT);
  };

  const drawStep = (
    step: OpinionScaleValue,
    label: ReactNode,
    classes: string,
    own: { place?: number; labelledBy?: string | undefined } = {},
  ) => (
    // In a Field, Base UI gives every radio the Field's own label and id. This one keeps them to
    // the group.
    <BaseField.Root key={step} render={contentsOnly}>
      <BaseRadio.Root
        value={step}
        data-slot={step === "none" ? "opinion-scale-none" : "opinion-scale-step"}
        data-value={step}
        data-first={own.place === 0 ? "" : undefined}
        data-last={own.place === lastStep ? "" : undefined}
        aria-labelledby={own.labelledBy}
        className={cn(
          "relative isolate flex min-w-0 cursor-(--glowyx-cursor-action,pointer) select-none items-center text-foreground tabular-nums leading-tight focus-visible:outline-hidden",
          "transition-[color,background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
          "data-checked:font-semibold data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-readonly:cursor-default forced-colors:data-disabled:text-[GrayText]",
          texts[size],
          step === "none"
            ? fills[tone === "sentiment" ? "neutral" : tone]
            : fillOf(tone, lastStep > 0 ? (own.place ?? 0) / lastStep : 1),
          tone === "sentiment" &&
            step !== "none" &&
            "[--glowyx-opinion-scale-hover-line:var(--glowyx-opinion-scale-edge)] [--glowyx-opinion-scale-hover:color-mix(in_oklab,var(--glowyx-opinion-scale-fill)_14%,var(--background))]",
          classes,
        )}
        onClick={(event: MouseEvent & { preventBaseUIHandler: () => void }) => {
          // Not for the keys: Space on the chosen step, which has no `detail`, leaves it chosen.
          if (!clearable || fixed || step !== current || event.detail === 0) return;
          event.preventBaseUIHandler();
          change(null, "clear", event.nativeEvent);
        }}
      >
        {shape === "line" && (
          <span aria-hidden="true" data-slot="opinion-scale-dot" className={cn(dotClasses)} />
        )}
        <span
          id={own.labelledBy && `${id}-${step}`}
          data-slot="opinion-scale-text"
          // The weight changes when it is chosen, and the place of nothing with it.
          className="min-w-0 wrap-anywhere"
        >
          {label}
        </span>
      </BaseRadio.Root>
    </BaseField.Root>
  );

  const words = points
    ? wordLayouts[orientation === "auto" ? (steps.length > 5 ? "many" : "few") : orientation]
    : undefined;
  const row = "gap-2.5 ps-0.5 py-1.5 text-start";
  const boxStep = cn(corner, heights[size], boxClasses);
  const stepClasses = words
    ? shape === "line"
      ? cn(rail, row, words.line)
      : cn(boxStep, "justify-start px-3 py-1.5 text-start", words.box)
    : shape === "line"
      ? cn(rail, railAcross, "flex-col-reverse justify-start gap-1.5 pt-0.5 pb-0.5 text-center")
      : cn(
          boxStep,
          "justify-center",
          shape === "circle" &&
            cn("aspect-square min-h-0 w-full justify-self-center rounded-full", circles[size]),
        );

  const nameOf = (place: number) =>
    place === 0 ? startLabel : place === lastStep ? endLabel : place === middle ? centerLabel : "";
  const drawSteps = (from: number, to: number) =>
    steps.slice(from, to).map((step, i) => {
      const place = from + i;
      const named = !points && nameOf(place);
      return drawStep(step.value, step.label ?? step.value, stepClasses, {
        place,
        // "0 Not likely": what stands below the ends is read with them.
        labelledBy: named ? `${id}-${step.value} ${id}-label-${place}` : undefined,
      });
    });

  /**
   * Numbers stand in two halves. Each is as narrow as steps of 24px allow, so when both have no room
   * beside each other, the second goes below the first, with its steps under theirs.
   */
  const half = steps.length > 5 ? Math.ceil(steps.length / 2) : steps.length;
  const drawHalf = (from: number, to: number) => {
    const count = to - from;
    const room = (steps: number) => `${steps - 1} * var(--glowyx-opinion-scale-gap)`;
    const style: CSSProperties = {
      gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`,
      flex: `${count} 1 calc(${count} * 1.5rem + ${room(count)})`,
      maxWidth:
        count < half
          ? `calc((100% - ${room(half)}) / ${half} * ${count} + ${room(count)})`
          : undefined,
    };
    return (
      <div
        data-slot="opinion-scale-half"
        className="grid items-end gap-(--glowyx-opinion-scale-gap)"
        style={style}
      >
        {drawSteps(from, to)}
      </div>
    );
  };

  return (
    <BaseRadioGroup<OpinionScaleValue>
      ref={ref}
      data-slot="opinion-scale"
      data-shape={shape}
      data-size={size}
      data-tone={tone}
      className={mergeClassName(
        cn(
          "@container relative flex w-full min-w-0 max-w-(--glowyx-opinion-scale-width) flex-col gap-2",
          "[--glowyx-opinion-scale-gap:clamp(2px,2cqi_-_4px,6px)] [--glowyx-opinion-scale-line:var(--input)]",
          "aria-invalid:[--glowyx-opinion-scale-line:var(--destructive)] data-invalid:[--glowyx-opinion-scale-line:var(--destructive)]",
          // Forced colours paint over the red.
          "forced-colors:aria-invalid:outline-2 forced-colors:aria-invalid:outline-dashed forced-colors:aria-invalid:outline-offset-4",
          "data-disabled:opacity-50 forced-colors:data-disabled:opacity-100",
        ),
        className,
      )}
      {...props}
      style={(state) => ({
        // Steps far apart are hard to take in as one scale. A max-w-* in className wins.
        ["--glowyx-opinion-scale-width" as string]: words
          ? orientation === "vertical"
            ? "24rem"
            : `${steps.length * 10}rem`
          : `${steps.length * widest[shape][size]}rem`,
        ...(typeof style === "function" ? style(state) : style),
      })}
      disabled={disabled}
      readOnly={readOnly}
      value={current}
      onValueChange={(next, details) =>
        change(next, "choose", details.event, () => details.cancel())
      }
      onKeyDownCapture={(event) => {
        onKeyDownCapture?.(event);
        const { key: pressed, ctrlKey, metaKey, altKey, nativeEvent } = event;
        if (event.defaultPrevented || ctrlKey || metaKey || altKey) return;
        // A Field takes it out of use as well, and a press still puts the focus on a step then.
        if (event.currentTarget.matches("[data-disabled],[data-readonly]")) return;
        if (nativeEvent.isComposing) return;
        if (/^\d$/.test(pressed)) {
          event.preventDefault();
          typeDigit(pressed);
          return;
        }
        flush();
        if (clearable && current !== null && (pressed === "Backspace" || pressed === "Delete")) {
          event.preventDefault();
          change(null, "clear", nativeEvent);
        }
      }}
      onBlur={(event) => {
        onBlur?.(event);
        if (!event.currentTarget.contains(event.relatedTarget)) flush();
      }}
    >
      {words ? (
        <div
          data-slot="opinion-scale-steps"
          className={cn("grid", shape === "line" ? "" : "gap-1.5", words.list)}
        >
          {drawSteps(0, steps.length)}
        </div>
      ) : (
        <div
          data-slot="opinion-scale-steps"
          className="flex flex-wrap gap-x-(--glowyx-opinion-scale-gap) gap-y-1.5"
        >
          {drawHalf(0, half)}
          {half < steps.length && drawHalf(half, steps.length)}
        </div>
      )}
      {!points && (startLabel || centerLabel || endLabel) && (
        <div
          data-slot="opinion-scale-labels"
          className="flex justify-between gap-3 text-muted-foreground text-xs"
        >
          {[0, middle, lastStep].map((place, i) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: the start, the middle and the end
              key={i}
              id={`${id}-label-${place}`}
              data-slot="opinion-scale-label"
              className={cn(
                "min-w-0 flex-1 wrap-break-word",
                i === 1 && (centerLabel && place > 0 ? "text-center" : "hidden"),
                i === 2 && "text-end",
              )}
            >
              {nameOf(place)}
            </span>
          ))}
        </div>
      )}
      {allowNone &&
        drawStep(
          "none",
          noneLabel,
          shape === "line"
            ? row
            : cn(
                boxStep,
                "min-h-8 justify-center self-start px-3 py-1",
                shape === "circle" && "rounded-full",
              ),
        )}
    </BaseRadioGroup>
  );
});
