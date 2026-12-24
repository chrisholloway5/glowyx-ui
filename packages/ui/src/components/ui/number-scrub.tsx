"use client";

import { NumberField as BaseNumberField } from "@base-ui/react/number-field";
import { cn } from "cn";
import { MinusIcon, PlusIcon } from "lucide-react";
import {
  type FocusEvent,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { FieldVariantContext } from "../../hooks/field-variant-provider.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { asciiDigits, parseDecimal } from "../../lib/decimal-text.js";
import { fieldClasses } from "../../lib/field-styles.js";
import { type FieldVariant, fieldVariants } from "../../lib/field-variants.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import {
  type NumberScrubTarget,
  numberScrubTargets,
  scrubDetails,
  stepOf,
  stepped,
} from "../../lib/number-scrub-target.js";
import type { NumberFieldProps } from "./number-field.js";

/** So far a hand moves in a press that was meant as a click, in pixels. */
const SLACK = 3;

export interface NumberScrubOwnProps {
  /** Which way to drag: to the right for more, or up for more. Default `"horizontal"`. */
  direction?: "horizontal" | "vertical" | undefined;
  /** How far the pointer goes for one step, in pixels. Default `2`. */
  pixelsPerStep?: number | undefined;
  /** The id of the field's input, for a scrub that stands neither in its label nor in the field. */
  htmlFor?: string | undefined;
}

export type NumberScrubProps = PartProps<"span"> & NumberScrubOwnProps;

/** Safari pushes the page down with its message when the pointer is locked. Only it knows this property. */
const isSafari = () => globalThis.CSS?.supports?.("hanging-punctuation", "first") ?? false;

/**
 * Words or an icon that change a number when they are dragged. Put it in the FieldLabel of a
 * NumberField. A press without a move goes to the field and selects the number.
 */
export const NumberScrub = forwardRef<HTMLElement, NumberScrubProps>(function NumberScrub(
  {
    direction = "horizontal",
    pixelsPerStep = 2,
    htmlFor,
    onPointerDown,
    onClick,
    children,
    ...props
  },
  ref,
) {
  /** Breaks off the drag that is going on. */
  const cancel = useRef<(() => void) | undefined>(undefined);
  /** Whether the press that ends now has moved, and so isn't a click. */
  const moved = useRef(false);
  useEffect(() => () => cancel.current?.(), []);

  const inputOf = (handle: Element): HTMLInputElement | null => {
    const root = handle.getRootNode() as Document | ShadowRoot;
    const found = htmlFor
      ? root.getElementById(htmlFor)
      : (handle.closest("label")?.control ??
        handle.closest("[data-slot=number-field-compact]")?.querySelector("input"));
    return (found as HTMLInputElement | null | undefined) ?? null;
  };

  const start = (press: ReactPointerEvent<HTMLElement>) => {
    onPointerDown?.(press);
    moved.current = false;
    if (press.defaultPrevented || press.button !== 0 || cancel.current) return;
    const handle = press.currentTarget;
    const input = inputOf(handle);
    const box = input && numberScrubTargets.get(input);
    if (!input || !box || input.matches(":disabled") || input.readOnly) return;

    const page = handle.ownerDocument;
    const view = page.defaultView ?? window;
    const { pointerId, pointerType } = press;
    const upright = direction === "vertical";
    const placeOf = (event: { clientX: number; clientY: number }) =>
      upright ? -event.clientY : event.clientX;
    const isLocked = () =>
      (handle.getRootNode() as Document | ShadowRoot).pointerLockElement === handle;

    let last = placeOf(press);
    let rest = 0;
    let wasLocked = false;
    let before: number | null = null;
    let now: number | null = null;

    const begin = () => {
      moved.current = true;
      // What was typed counts before the drag goes on from it.
      flushSync(() => input.blur());
      before = box.current.value;
      now = before;
      handle.setAttribute("data-dragging", "");
      const hold = () => {
        try {
          handle.setPointerCapture?.(pointerId);
        } catch {
          // Let go in the meantime.
        }
      };
      // A locked pointer is out of sight and never comes to the edge of the screen. The browser may
      // say no, and then the drag ends there.
      if (pointerType !== "mouse" || !handle.requestPointerLock || isSafari()) hold();
      else {
        const lock = handle.requestPointerLock() as Promise<void> | undefined;
        lock?.then(() => {
          if (!cancel.current) page.exitPointerLock();
        }, hold);
      }
    };

    const end = (canceled: boolean, event: Event) => {
      cancel.current = undefined;
      for (const [type, listener] of listeners) view.removeEventListener(type, listener, true);
      if (!moved.current) return;
      handle.removeAttribute("data-dragging");
      if (isLocked()) page.exitPointerLock();
      if (now === before) return;
      if (canceled) box.current.change(before, event);
      else box.current.commit(now, event);
    };

    const move = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      if (!handle.isConnected) {
        end(true, event);
        return;
      }
      if (pointerType === "mouse" && !(event.buttons & 1)) {
        // Let go where nobody saw it.
        end(false, event);
        return;
      }
      const locked = isLocked();
      wasLocked ||= locked;
      rest += locked ? (upright ? -event.movementY : event.movementX) : placeOf(event) - last;
      last = placeOf(event);
      if (!moved.current) {
        if (Math.abs(rest) < SLACK) return;
        begin();
      }
      event.preventDefault();
      const steps = Math.trunc(rest / pixelsPerStep);
      if (steps === 0) return;
      rest -= steps * pixelsPerStep;
      const target = box.current;
      const next = stepped(target, now ?? target.from ?? 0, stepOf(target, event), steps);
      // It turns back at once from a limit.
      if (next === target.min || next === target.max) rest = 0;
      if (next === now) return;
      now = next;
      target.change(next, event);
    };
    const up = (event: PointerEvent) => {
      if (event.pointerId === pointerId) end(false, event);
    };
    const lose = (event: PointerEvent) => {
      if (event.pointerId === pointerId) end(true, event);
    };
    const key = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape" || !moved.current) return;
      event.preventDefault();
      // It ends the drag, not the dialog around it.
      event.stopPropagation();
      end(true, event);
    };
    // The browser takes Escape for itself while it holds the pointer, and only says that it let go.
    const unlock = (event: Event) => {
      if (wasLocked && !isLocked()) end(true, event);
    };
    const prevent = (event: Event) => {
      if (moved.current) event.preventDefault();
    };
    const listeners = [
      ["pointermove", move],
      ["pointerup", up],
      ["pointercancel", lose],
      ["keydown", key],
      ["pointerlockchange", unlock],
      ["contextmenu", prevent],
      ["dragstart", prevent],
    ] as [string, EventListener][];
    for (const [type, listener] of listeners) view.addEventListener(type, listener, true);
    cancel.current = () => end(true, press.nativeEvent);
  };

  const click = (event: MouseEvent<HTMLElement>) => {
    onClick?.(event);
    const input = event.defaultPrevented ? null : inputOf(event.currentTarget);
    if (!input) return;
    // The label would put the focus in the field as well, after a drag too.
    event.preventDefault();
    if (moved.current && event.detail !== 0) return;
    input.focus();
    input.select();
  };

  return usePart(
    "span",
    "number-scrub",
    [
      "inline-flex select-none items-center gap-1.5 [-webkit-touch-callout:none]",
      "transition-colors duration-150 motion-reduce:transition-none data-dragging:text-primary forced-colors:data-dragging:text-[Highlight]",
      // A finger that goes the other way scrolls the page.
      direction === "vertical"
        ? "cursor-ns-resize [touch-action:pan-x_pinch-zoom]"
        : "cursor-ew-resize [touch-action:pan-y_pinch-zoom]",
      "[[data-disabled]_&]:cursor-(--glowyx-cursor-disabled,not-allowed) [[data-readonly]_&]:cursor-default",
      "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
    ].join(" "),
    { ...props, children, onPointerDown: start, onClick: click },
    ref,
  );
});

const operators: Readonly<Record<string, string>> = {
  "−": "-",
  "–": "-",
  "×": "*",
  x: "*",
  X: "*",
  "÷": "/",
  ":": "/",
};

/** Whether a text is more than one number. A minus in front belongs to the number. */
const isExpression = (text: string) => /[+*/()×÷:xX ]|(?!^)[-−–]/.test(text.trimStart());

/** A unit as an expression, whatever signs are in it. */
const unitPattern = (unit: string) =>
  [...unit].map((char) => `\\u{${char.codePointAt(0)?.toString(16)}}`).join("");

/** Whether something of the unit is in a text, which people type along. */
const hasUnit = (text: string, unit: string | undefined) =>
  [...(unit?.toLowerCase() ?? "")].some(
    (char) => !/[\d.,\s]/.test(char) && text.toLowerCase().includes(char),
  );

/**
 * Works out "120/2+8": numbers, brackets and + - * /, and the unit after a number. `null` when it makes
 * no sense. It runs no code.
 */
function workOut(
  text: string,
  locale: Intl.LocalesArgument | undefined,
  unit: string | undefined,
): number | null {
  const pieces =
    asciiDigits(text)
      // An "x" between two numbers is a sign, even where it is the unit as well.
      .replace(new RegExp(`(\\d\\s*)${unitPattern(unit ?? "")}(?!\\s*[\\d(])`, "giu"), "$1")
      .replace(/[−–×xX÷:]/g, (sign) => operators[sign] ?? sign)
      // "1 000" is one number.
      .replace(/(\d) (?=\d{3}(?!\d))/g, "$1")
      .match(/\d[\d.,'’٫٬\u00a0\u202f]*|[.,]\d+|\S/g) ?? [];
  let at = 0;
  const one = (): number => {
    const piece = pieces[at++];
    if (piece === "-") return -one();
    if (piece === "+") return one();
    if (piece === "(") {
      const inside = sum();
      return pieces[at++] === ")" ? inside : Number.NaN;
    }
    const read = piece && /\d/.test(piece) ? parseDecimal(piece, locale) : null;
    return read === null ? Number.NaN : Number(read);
  };
  const product = (): number => {
    let value = one();
    while (pieces[at] === "*" || pieces[at] === "/") {
      value = pieces[at++] === "*" ? value * one() : value / one();
    }
    return value;
  };
  const sum = (): number => {
    let value = product();
    while (pieces[at] === "+" || pieces[at] === "-") {
      value = pieces[at++] === "+" ? value + product() : value - product();
    }
    return value;
  };
  // Deeper than anybody types, and before it is too deep for the reader.
  if (pieces.length > 200) return null;
  const value = sum();
  // What a float adds to 0.1 + 0.2 is in no digit that people see.
  return at === pieces.length && Number.isFinite(value) ? Number(value.toPrecision(12)) : null;
}

export interface NumberFieldCompactOwnProps {
  /** The name of the number in full, such as "Width": read to screen readers, and shown over the handle. */
  label?: string | undefined;
  /** What stands at the start and can be dragged: a letter or an icon. Without it there is none. */
  handle?: ReactNode | undefined;
  /** A small unit after the number, such as "px". It isn't part of the text one edits. */
  unit?: string | undefined;
  /** How far the pointer goes for one step, in pixels. Default `2`. */
  pixelsPerStep?: number | undefined;
  /** The height: 28 or 32px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** Shows minus and plus buttons too. Default `false`. */
  steppers?: boolean | undefined;
  /**
   * Says that several things with different numbers are selected: `mixedLabel` stands there until the
   * first change, which is meant for all of them. A `value` beside it is where a change begins.
   * Default `false`.
   */
  mixed?: boolean | undefined;
  /** What stands there while it is mixed. Default "Mixed". */
  mixedLabel?: string | undefined;
  /** Lets people type a sum, such as "120/2+8", which Enter or leaving the field works out. Default `false`. */
  expression?: boolean | undefined;
}

export type NumberFieldCompactProps = NumberFieldCompactOwnProps &
  Omit<NumberFieldProps, keyof NumberFieldCompactOwnProps | "maxLength">;

const compactSizes = {
  sm: "h-7 text-(length:--field-text)/normal [--field-text:1rem] sm:[--field-text:0.75rem] pointer-coarse:[--field-text:1rem]",
  md: "h-8 text-(length:--field-text)/normal [--field-text:1rem] sm:[--field-text:0.8125rem] pointer-coarse:[--field-text:1rem]",
};

const stepperClasses = [
  "inline-flex size-6 max-h-full shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-(--glowyx-radius-control,calc(var(--radius)*4)) bg-transparent text-muted-foreground",
  "transition-colors duration-150 focus-visible:outline-hidden motion-reduce:transition-none",
  "hover:bg-(--field-hover,--theme(--color-muted)) hover:text-foreground focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
  "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50 data-readonly:invisible forced-colors:data-disabled:opacity-100",
  "[&_svg]:pointer-events-none [&_svg]:size-3.5 [&_svg]:shrink-0",
];

/**
 * A narrow number field for the side panel of an editor, whose letter or icon at the start can be
 * dragged. As in NumberField, what names and describes it goes to the input, every other prop and
 * `ref` to the frame.
 */
export const NumberFieldCompact = forwardRef<HTMLDivElement, NumberFieldCompactProps>(
  function NumberFieldCompact(
    {
      label,
      handle,
      unit,
      pixelsPerStep,
      size = "md",
      variant,
      steppers = false,
      mixed = false,
      mixedLabel = "Mixed",
      expression = false,
      decrementLabel = "Decrease",
      incrementLabel = "Increase",
      placeholder,
      "aria-label": ariaLabel = label,
      "aria-labelledby": ariaLabelledBy,
      "aria-describedby": ariaDescribedBy,
      "aria-invalid": ariaInvalid,
      "aria-required": ariaRequired,
      "aria-errormessage": ariaErrorMessage,
      autoFocus,
      autoComplete,
      inputMode,
      enterKeyHint,
      tabIndex,
      className,
      value: valueProp,
      defaultValue = null,
      onValueChange,
      onValueCommitted,
      ...props
    },
    forwardedRef,
  ) {
    const { min, max, step, smallStep, largeStep, locale } = props;
    const { key, ref } = useFormReset(forwardedRef);
    const inherited = useContext(FieldVariantContext);
    const unitId = useId();
    const input = useRef<HTMLInputElement>(null);
    const [value, setValue] = useResetValue(key, valueProp, defaultValue);
    /** Set by the first change, until something else is selected. */
    const [settled, setSettled] = useState(false);
    const [was, setWas] = useState({ mixed, key });
    if (was.mixed !== mixed || was.key !== key) {
      setWas({ mixed, key });
      setSettled(false);
    }
    const isMixed = mixed && !settled;
    const shown = isMixed ? null : value;

    const change: NonNullable<NumberFieldProps["onValueChange"]> = (next, details) => {
      onValueChange?.(next, details);
      if (details.isCanceled) return;
      setValue(next);
      setSettled(true);
    };
    const target: { current: NumberScrubTarget } = useRef({
      value: shown,
      change: () => {},
      commit: () => {},
    });
    useEffect(() => {
      target.current = {
        ...{ value: shown, from: value, min, max, step, smallStep, largeStep },
        change: (next, event) => {
          change(next, scrubDetails(event));
          // Escape in a drag, over a number that was mixed.
          if (next === null) setSettled(false);
        },
        commit: (next, event) =>
          onValueCommitted?.(next, scrubDetails(event) as BaseNumberField.Root.CommitEventDetails),
      };
      // A reset of the form brings another input.
      if (input.current) numberScrubTargets.set(input.current, target);
    });

    /** A sum that isn't worked out yet. Base UI's input takes one number and stands back for it. */
    const [sum, setSum] = useState<string | null>(null);
    /** The number from before anybody typed. */
    const start = useRef<number | null>(null);
    /** Whether Base UI wouldn't read a text, or would make 0.5 of "50%". */
    const isOurs = (text: string) => (expression && isExpression(text)) || hasUnit(text, unit);
    /** Set while the field is left with a sum: what Base UI makes of the text before it is no answer. */
    const hush = useRef(false);

    const settle = (event: FocusEvent<HTMLInputElement>) => {
      if (sum === null) return;
      hush.current = true;
      queueMicrotask(() => {
        hush.current = false;
      });
      setSum(null);
      const { nativeEvent } = event;
      const result = workOut(sum, locale, unit);
      const next = result === null ? start.current : stepped(target.current, result, 1, 0);
      if (next !== value) change(next, scrubDetails(nativeEvent));
      if (next !== start.current) target.current.commit(next, nativeEvent);
      start.current = next;
    };
    /** Leaves the field and comes back, so that it shows the result as any other number. */
    const workOutNow = (element: HTMLInputElement) => {
      // Drawn before it is selected, or the new text would take the selection away.
      flushSync(() => element.blur());
      element.focus();
      element.select();
    };

    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
      const { key: pressed, currentTarget, nativeEvent } = event;
      if (currentTarget.readOnly || nativeEvent.isComposing) return;
      const isStep = pressed === "ArrowUp" || pressed === "ArrowDown";
      if (isMixed && value !== null && isStep && currentTarget.value === "") {
        // Base UI would begin at 0.
        (event as unknown as { preventBaseUIHandler: () => void }).preventBaseUIHandler();
        event.preventDefault();
        const by = stepOf(target.current, event);
        const next = stepped(target.current, value, by, pressed === "ArrowUp" ? 1 : -1);
        change(next, scrubDetails(nativeEvent));
        target.current.commit(next, nativeEvent);
        return;
      }
      if (!expression && sum === null) return;
      if (sum !== null) {
        if (pressed === "Enter") workOutNow(currentTarget);
        else if (pressed === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          setSum(null);
        } else if (isStep) {
          event.preventDefault();
          workOutNow(currentTarget);
        }
      }
      // Base UI holds back every key that is in no number.
      const isTyped = pressed.length === 1 && hasUnit(pressed, unit);
      if (sum !== null || isTyped || /^[-−–+*/()×÷:xX ]$/.test(pressed)) {
        (event as unknown as { preventBaseUIHandler: () => void }).preventBaseUIHandler();
      }
    };

    const inputProps = {
      ...(autoFocus !== undefined && { autoFocus: autoFocus && key === 0 }),
      ...(autoComplete !== undefined && { autoComplete }),
      ...(expression && { inputMode: "text" as const }),
      ...(inputMode !== undefined && { inputMode }),
      ...(enterKeyHint !== undefined && { enterKeyHint }),
      ...(tabIndex !== undefined && { tabIndex }),
      ...(sum !== null && { value: sum }),
    };

    return (
      <BaseNumberField.Root
        key={key}
        ref={ref}
        data-slot="number-field-compact"
        data-size={size}
        data-mixed={isMixed ? "" : undefined}
        className={mergeClassName(
          cn(
            fieldClasses.box,
            fieldClasses.frameStates,
            compactSizes[size],
            fieldVariants[variant ?? inherited],
          ),
          className,
        )}
        {...props}
        value={shown}
        onValueChange={(next, details) => {
          if (hush.current) details.cancel();
          else change(next, details);
        }}
        onValueCommitted={(next, details) => {
          if (!hush.current) onValueCommitted?.(next, details);
        }}
      >
        <BaseNumberField.Group
          data-slot="number-field-compact-group"
          className="relative flex h-full items-center"
          // Its own word on a disabled field, so that the dimmed unit isn't taken for a faint text.
          render={(group, { disabled }) => <div {...group} aria-disabled={disabled || undefined} />}
        >
          {handle !== undefined && handle !== null && (
            <NumberScrub
              aria-hidden="true"
              title={label}
              pixelsPerStep={pixelsPerStep}
              className={cn(
                "h-full min-w-6 shrink-0 justify-center ps-2 pe-1 text-muted-foreground",
                "[[data-disabled]_&]:pointer-events-none hover:text-foreground data-dragging:text-primary",
                "[&_svg:not([class*='size-'])]:size-3.5",
              )}
            >
              {handle}
            </NumberScrub>
          )}
          <BaseNumberField.Input
            ref={input}
            data-slot="number-field-compact-input"
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            aria-describedby={
              [ariaDescribedBy, unit && !isMixed && unitId].filter(Boolean).join(" ") || undefined
            }
            aria-invalid={ariaInvalid}
            aria-required={ariaRequired}
            aria-errormessage={ariaErrorMessage}
            placeholder={isMixed ? mixedLabel : placeholder}
            {...inputProps}
            onFocus={() => {
              // Not on coming back with a result, which this render doesn't know yet.
              if (!hush.current) start.current = shown;
            }}
            onBlur={settle}
            onKeyDown={onKeyDown}
            onPaste={(event) => {
              if (sum === null && !isOurs(event.clipboardData.getData("text/plain"))) return;
              // The browser puts it in, and onChange has the whole text then.
              event.preventBaseUIHandler();
            }}
            onChange={(event) => {
              const { value: text } = event.currentTarget;
              if (sum === null && !isOurs(text)) return;
              event.preventBaseUIHandler();
              setSum(text);
            }}
            className={cn(
              fieldClasses.typing,
              "h-full min-w-0 flex-1 text-ellipsis border-0 bg-transparent pe-2 text-[length:inherit] text-inherit tabular-nums outline-none disabled:cursor-(--glowyx-cursor-disabled,not-allowed)",
              handle === undefined || handle === null ? "ps-2" : "ps-0.5",
              // The word stands in place of a number and is no hint.
              isMixed && "placeholder:text-foreground",
            )}
          />
          {unit && !isMixed && (
            <span
              id={unitId}
              data-slot="number-field-compact-unit"
              className="pointer-events-none shrink-0 select-none pe-2 text-muted-foreground text-xs"
            >
              {unit}
            </span>
          )}
          {steppers && (
            <span
              data-slot="number-field-compact-steppers"
              className="flex h-full items-center pe-0.5"
            >
              <BaseNumberField.Decrement
                data-slot="number-field-compact-decrement"
                aria-label={decrementLabel}
                className={cn(stepperClasses)}
              >
                <MinusIcon aria-hidden="true" />
              </BaseNumberField.Decrement>
              <BaseNumberField.Increment
                data-slot="number-field-compact-increment"
                aria-label={incrementLabel}
                className={cn(stepperClasses)}
              >
                <PlusIcon aria-hidden="true" />
              </BaseNumberField.Increment>
            </span>
          )}
        </BaseNumberField.Group>
      </BaseNumberField.Root>
    );
  },
);
