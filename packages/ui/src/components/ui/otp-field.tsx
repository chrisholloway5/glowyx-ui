"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { mergeProps } from "@base-ui/react/merge-props";
import { OTPField as BaseOTPField } from "@base-ui/react/otp-field";
import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  createContext,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type Ref,
  useContext,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  version,
} from "react";
import { flushSync } from "react-dom";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import { mergeClassName } from "../../lib/merge-class-name.js";

type Validation = NonNullable<BaseOTPField.Root.Props["validationType"]>;

const allowed: Record<Validation, string> = {
  numeric: "\\d",
  alpha: "[a-zA-Z]",
  alphanumeric: "[a-zA-Z\\d]",
  none: "\\S",
};

/** Arabic, Persian and full-width digits as the 0 to 9 that a server compares with. */
const latinDigits = (text: string) =>
  text.replace(/[\u0660-\u0669\u06f0-\u06f9\uff10-\uff19]/g, (digit) =>
    String(digit.charCodeAt(0) & 15),
  );

/**
 * The whole code in a text such as "Acme 24: your code is 123 456". Letters could be any word, so a
 * run with a digit in it comes first, best in capitals, and then a word in capitals. Among those one
 * piece is preferred to groups with dashes, and these to groups with spaces.
 */
function codeIn(text: string, length: number, type: Validation): string | undefined {
  if (type === "none") {
    const all = text.replace(/\s/g, "");
    return Array.from(all).length === length ? all : undefined;
  }
  const codes = ["", "[-–]?", "[\\s–-]?"].flatMap((gap) => {
    const run = `${allowed[type]}(?:${gap}${allowed[type]}){${length - 1}}`;
    // The lookahead takes nothing, so runs that overlap are all found.
    const runs = text.matchAll(new RegExp(`(?<![\\p{L}\\d])(?=(${run})(?![\\p{L}\\d]))`, "gu"));
    return Array.from(runs, ([, found = ""]) => found.replace(/[\s–-]/g, ""));
  });
  const capitals = codes.filter((code) => code === code.toUpperCase());
  const withDigit = (code: string) => /\d/.test(code);
  return (
    capitals.find(withDigit) ??
    codes.find(withDigit) ??
    capitals[0] ??
    codes.find((code) => code === text.replace(/[\s–-]/g, ""))
  );
}

/** The sizes that `groups` asks for, made to add up to `length`. */
function groupSizes(length: number, groups: readonly number[]): number[] {
  const sizes: number[] = [];
  let left = length;
  for (const size of [...groups, length]) {
    if (left > 0 && size > 0) sizes.push(Math.min(size, left));
    left -= size;
  }
  return sizes;
}

export interface OTPFieldOwnProps {
  /** How many characters the code has. Default `6`. */
  length?: number | undefined;
  /** The boxes: 36, 40 or 48px. Default `"md"`. */
  size?: FieldSize | undefined;
  /** Boxes with space between them, boxes that share their borders, or a line under each character. Default `"separate"`. */
  variant?: "separate" | "joined" | "line" | undefined;
  /** How many boxes stand together, with a dash between the groups: `[3, 3]`. */
  groups?: readonly number[] | undefined;
  /** The name of each box but the first, which has the field's. Default "Character 2 of 6". */
  slotLabel?: ((index: number, length: number) => string) | undefined;
  /** The first box, to focus the field from code. */
  inputRef?: Ref<HTMLInputElement> | undefined;
}

type SlotEvents = Pick<
  BaseOTPField.Input.Props,
  "onChange" | "onCompositionStart" | "onInput" | "onKeyDown" | "onMouseDown" | "onPaste"
>;

type SlotContext = Pick<OTPFieldOwnProps, "slotLabel"> &
  Pick<
    ComponentPropsWithoutRef<"input">,
    "aria-label" | "aria-labelledby" | "aria-invalid" | "autoFocus"
  > & {
    size: FieldSize;
    variant: NonNullable<OTPFieldOwnProps["variant"]>;
    events: SlotEvents;
  };

const OTPFieldContext = createContext<SlotContext>({
  size: "md",
  variant: "separate",
  events: {},
});

export type OTPFieldProps = Omit<BaseOTPField.Root.Props, "length"> & OTPFieldOwnProps;

/**
 * Boxes for a one-time code. Without children it draws them itself. `aria-label`,
 * `aria-labelledby`, `aria-invalid` and `autoFocus` reach the boxes; every other prop, and `ref`,
 * goes to the root. To focus the field from code, use `inputRef`.
 */
export const OTPField = forwardRef<HTMLDivElement, OTPFieldProps>(function OTPField(
  {
    length = 6,
    size = "md",
    variant = "separate",
    groups,
    slotLabel,
    inputRef,
    validationType = "numeric",
    normalizeValue,
    value,
    defaultValue = "",
    onValueChange,
    onValueComplete,
    onBlur,
    dir = validationType === "none" ? undefined : "ltr",
    autoFocus,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    "aria-invalid": ariaInvalid,
    className,
    children,
    ...props
  },
  forwardedRef,
) {
  const root = useRef<HTMLDivElement>(null);
  const { key, ref } = useFormReset(root);
  useImperativeHandle(forwardedRef, () => root.current as HTMLDivElement, []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: another length can bring another first box
  useImperativeHandle(
    inputRef,
    () => root.current?.querySelector("[data-slot=otp-field-slot]") as HTMLInputElement,
    // eslint-disable-next-line -- what it depends on is chosen on purpose
    [length],
  );
  const [current, setCurrent] = useResetValue(key, value, defaultValue);
  // What the boxes hold for the moment in which `retype` works.
  const [held, setHeld] = useState<string | null>(null);
  // Whether the person chose the box they are in. Until then, the focus is where the code ended.
  const chosen = useRef(false);

  const events = useMemo<SlotEvents>(() => {
    const slots = () =>
      Array.from(
        root.current?.querySelectorAll<HTMLInputElement>("[data-slot=otp-field-slot]") ?? [],
      );
    // The browser has changed `value` by the time of a change event. The attribute is what React drew.
    const drawn = () =>
      slots()
        .map((slot) => slot.defaultValue)
        .join("");
    const one = new RegExp(`^${allowed[validationType]}$`);

    /**
     * Types `text` after `kept`, as if the boxes held no more than that. Base UI calls a code
     * complete only when its last box was empty before, so a second try over a wrong code would never
     * be. It also puts a whole code after what is there already.
     */
    const retype = (kept: string, text: string) => {
      const target = slots()[Array.from(kept).length];
      if (!target) return;
      flushSync(() => setHeld(kept));
      // Past React's own setter, or it wouldn't notice the change.
      const prototype = (target.ownerDocument.defaultView ?? window).HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(prototype, "value")?.set?.call(target, text);
      target.dispatchEvent(new Event("input", { bubbles: true }));
      setHeld(null);
    };

    /** Whether what an input method writes now is another try over a full field. */
    let overFull = false;
    /**
     * Firefox sends one more event after an input method is done. Base UI has put the text in by then, so it would
     * count as the first character of the next try.
     */
    const isEcho = (event: Event) => {
      const { inputType, isComposing } = event as InputEvent;
      return inputType === "insertCompositionText" && !isComposing && !overFull;
    };

    /** Whether a character typed into a full field is the start, or the end, of another try. */
    const retry = (box: HTMLInputElement, character: string) => {
      const all = slots();
      const before = drawn();
      if (Array.from(before).length < all.length || !one.test(character)) return false;
      if (box.getAttribute("aria-invalid") === "true" && !chosen.current) {
        retype("", character);
        return true;
      }
      if (box !== all[all.length - 1]) return false;
      const kept = Array.from(before).slice(0, -1).join("");
      const next = kept + character;
      // The last key pressed twice is no other try.
      if (chosen.current || before !== (normalizeValue?.(next) ?? next)) retype(kept, character);
      return true;
    };

    return {
      onMouseDown() {
        chosen.current = true;
      },
      onKeyDown(event) {
        const box = event.currentTarget;
        if (event.defaultPrevented || event.nativeEvent.isComposing) return;
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        if (/^(Arrow|Home|End)/.test(event.key)) chosen.current = true;
        if (box.readOnly) return;
        // Base UI's Backspace also goes back a box, and the next character would replace the one
        // before. Its Delete takes the character out and stays.
        if (event.key === "Backspace" && box.value) event.key = "Delete";
        else if (retry(box, latinDigits(event.key))) {
          event.preventDefault();
          event.preventBaseUIHandler();
        }
      },
      onCompositionStart(event) {
        const box = event.currentTarget;
        const all = slots();
        const isRefused = box.getAttribute("aria-invalid") === "true" && !chosen.current;
        const isFull = Array.from(drawn()).length >= all.length;
        overFull = isFull && (isRefused || box === all[all.length - 1]);
        // Base UI would write over the last character, and tell of no other try.
        if (overFull) event.preventBaseUIHandler();
      },
      onChange(event) {
        const box = event.currentTarget;
        const text = validationType === "alpha" ? box.value : latinDigits(box.value);
        if (text !== box.value) box.value = text;
        const before = drawn();
        const code = before && codeIn(text, slots().length, validationType);
        if (code) retype("", code);
        // A phone's keyboard doesn't say which key it was, so its typing is seen here first.
        else if (!before || isEcho(event.nativeEvent) || !retry(box, text)) return;
        event.preventBaseUIHandler();
      },
      onInput(event) {
        const box = event.currentTarget;
        // A phone's keyboard typed the character that the box holds. React calls that no change, so
        // onChange stays silent and the key would be lost.
        if (isEcho(event.nativeEvent)) return;
        if (!box.value || box.value !== box.defaultValue || retry(box, box.value)) return;
        const all = slots();
        all[all.indexOf(box) + 1]?.focus();
      },
      onPaste(event) {
        const box = event.currentTarget;
        if (event.defaultPrevented || box.readOnly) return;
        const code = codeIn(
          latinDigits(event.clipboardData.getData("text/plain")),
          slots().length,
          validationType,
        );
        if (!code) return;
        event.preventDefault();
        event.preventBaseUIHandler();
        retype("", code);
      },
    };
  }, [validationType, normalizeValue]);

  const context = useMemo(
    () => ({
      size,
      variant,
      slotLabel,
      autoFocus,
      events,
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy,
      "aria-invalid": ariaInvalid,
    }),
    [size, variant, slotLabel, autoFocus, events, ariaLabel, ariaLabelledBy, ariaInvalid],
  );

  const field = (
    <OTPFieldContext.Provider value={context}>
      <BaseOTPField.Root
        ref={ref}
        data-slot="otp-field"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        // No wider than its boxes, so that it stands at the start of a page from right to left too.
        className={mergeClassName(
          "flex w-fit max-w-full flex-wrap items-center gap-x-2 gap-y-3",
          className,
        )}
        {...props}
        dir={dir}
        length={length}
        validationType={validationType}
        normalizeValue={normalizeValue}
        value={held ?? current}
        onValueChange={(next, details) => {
          onValueChange?.(next, details);
          if (!details.isCanceled) setCurrent(next);
        }}
        onValueComplete={(code, details) => {
          chosen.current = false;
          onValueComplete?.(code, details);
        }}
        onBlur={(event) => {
          onBlur?.(event);
          if (!event.currentTarget.contains(event.relatedTarget)) chosen.current = false;
        }}
      >
        {children ?? drawGroups(length, groups, variant)}
      </BaseOTPField.Root>
    </OTPFieldContext.Provider>
  );
  // A code reads from left to right on every page, and so the arrow keys follow it.
  return dir === "ltr" || dir === "rtl" ? (
    <DirectionProvider direction={dir}>{field}</DirectionProvider>
  ) : (
    field
  );
});

function drawGroups(
  length: number,
  groups: readonly number[] | undefined,
  variant: OTPFieldOwnProps["variant"],
) {
  // A long code without groups breaks in the middle on a narrow page, not wherever it is full.
  const halves = length > 6 && variant !== "joined" ? [Math.ceil(length / 2)] : [];
  return groupSizes(length, groups ?? halves).map((size, group) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: boxes have nothing but their place
    <Fragment key={group}>
      {groups && group > 0 && <OTPFieldSeparator />}
      <OTPFieldGroup>
        {Array.from({ length: size }, (_, slot) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the same
          <OTPFieldSlot key={slot} />
        ))}
      </OTPFieldGroup>
    </Fragment>
  ));
}

export type OTPFieldGroupProps = PartProps<"div">;

/** Boxes that stand together. On a narrow page the next group goes below. */
export const OTPFieldGroup = forwardRef<HTMLDivElement, OTPFieldGroupProps>(
  function OTPFieldGroup(props, ref) {
    const { variant } = useContext(OTPFieldContext);
    return usePart(
      "div",
      "otp-field-group",
      // As narrow as its boxes can be before it goes to a line of its own, and never wider than they are.
      `flex max-w-max [flex:1_1_min-content] ${variant === "joined" ? "" : "gap-(--glowyx-otp-field-gap,--spacing(2))"}`,
      props,
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

const slotClasses = {
  // The width gives way before the row breaks. The text is never under 16px, or iOS would zoom in.
  size: {
    sm: "h-(--glowyx-otp-field-size,--spacing(9)) max-w-(--glowyx-otp-field-size,--spacing(9)) text-base",
    md: "h-(--glowyx-otp-field-size,--spacing(10)) max-w-(--glowyx-otp-field-size,--spacing(10)) text-lg",
    lg: "h-(--glowyx-otp-field-size,--spacing(12)) max-w-(--glowyx-otp-field-size,--spacing(12)) text-xl",
  },
  variant: {
    separate:
      "min-w-8 rounded-(--glowyx-otp-field-radius,var(--glowyx-fields-corner,var(--glowyx-radius-field,--theme(--radius-md))))",
    joined:
      "min-w-7 rounded-none not-first:-ms-px first:rounded-s-(--glowyx-otp-field-radius,--theme(--radius-md)) last:rounded-e-(--glowyx-otp-field-radius,--theme(--radius-md)) focus-visible:z-10",
    line: "min-w-8 rounded-none border-x-0 border-t-0 border-b-2 [--field-bg:transparent] shadow-none focus-visible:rounded-sm",
  },
};

/** `render` and `children` are left out: a box is always an input. */
export type OTPFieldSlotProps = Omit<BaseOTPField.Input.Props, "render" | "children">;

/** One box, for one character. */
export const OTPFieldSlot = forwardRef<HTMLInputElement, OTPFieldSlotProps>(function OTPFieldSlot(
  { className, onChange, onCompositionStart, onInput, onKeyDown, onMouseDown, onPaste, ...props },
  forwardedRef,
) {
  const { size, variant, slotLabel, autoFocus, events, ...aria } = useContext(OTPFieldContext);
  return (
    <BaseOTPField.Input
      ref={forwardedRef}
      data-slot="otp-field-slot"
      className={mergeClassName(
        cn(
          fieldClasses.box,
          fieldClasses.states,
          "relative p-0 text-center font-medium tabular-nums caret-primary selection:bg-transparent selection:text-foreground not-aria-invalid:data-complete:border-primary",
          slotClasses.size[size],
          slotClasses.variant[variant],
          // One box after the other in red rings is too much where they touch or have no frame.
          variant !== "separate" && "aria-invalid:not-focus-visible:ring-0",
        ),
        className,
      )}
      {...props}
      {...mergeProps<"input">(events, {
        onChange,
        onCompositionStart,
        onInput,
        onKeyDown,
        onMouseDown,
        onPaste,
      })}
      // Base UI knows a box's place, and gives the first the name of the field.
      render={({ ref, ...slot }, { index, length }) => {
        const own = index === 0 ? aria : props;
        const label =
          index === 0
            ? aria["aria-label"]
            : (props["aria-label"] ??
              slotLabel?.(index, length) ??
              `Character ${index + 1} of ${length}`);
        return (
          <input
            // Base UI counts the boxes as they are drawn. In StrictMode React 18 draws each twice, and warns of the
            // ids that come of it. They are right again before anybody sees them.
            suppressHydrationWarning={version.startsWith("18.")}
            {...slot}
            ref={ref}
            // biome-ignore lint/a11y/noAutofocus: only when the app asks for it
            autoFocus={index === 0 ? autoFocus : undefined}
            aria-label={label}
            aria-labelledby={
              own["aria-labelledby"] ?? (label ? undefined : slot["aria-labelledby"])
            }
            aria-invalid={aria["aria-invalid"] ?? slot["aria-invalid"]}
          />
        );
      }}
    />
  );
});

export type OTPFieldSeparatorProps = PartProps<"div">;

/** A short dash between two groups, or what you put in it. Screen readers pass it by. */
export const OTPFieldSeparator = forwardRef<HTMLDivElement, OTPFieldSeparatorProps>(
  function OTPFieldSeparator(props, ref) {
    return usePart(
      "div",
      "otp-field-separator",
      `shrink-0 text-muted-foreground ${props.children ? "" : "w-3 border-current border-t-2"}`,
      props,
      ref as ForwardedRef<HTMLElement>,
      { "aria-hidden": true },
    );
  },
);
