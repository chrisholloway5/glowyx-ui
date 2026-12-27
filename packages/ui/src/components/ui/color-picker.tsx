"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import { CircleAlertIcon, CircleCheckIcon, PipetteIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  createContext,
  forwardRef,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { FieldVariantContext } from "../../hooks/field-variant-provider.js";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PointerDragPoint, usePointerDrag } from "../../hooks/use-pointer-drag.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import {
  type AnyColor,
  type Color,
  type ColorFormat,
  colorName,
  contrastRatio,
  convertColor,
  formatColor,
  parseColor,
} from "../../lib/color-math.js";
import { asciiDigits } from "../../lib/decimal-text.js";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import { type FieldVariant, fieldVariants } from "../../lib/field-variants.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { Button, type ButtonProps } from "./button.js";
import {
  ColorSwatch,
  ColorSwatchPicker,
  type ColorSwatchPickerColor,
  type ColorSwatchPickerLook,
} from "./color-swatch-picker.js";
import { FormValue, type FormValueField } from "./form-value.js";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "./input-group.js";
import { NativeSelect } from "./native-select.js";
import {
  Popover,
  PopoverContent,
  type PopoverContentProps,
  type PopoverProps,
  PopoverTrigger,
  type PopoverTriggerProps,
} from "./popover.js";

/** How well a text can be read, by WCAG: `large` is enough for large text only. */
export type ColorPickerContrastLevel = "AAA" | "AA" | "large" | "fail";

export interface ColorPickerLabels {
  /** Names the trigger when nothing else does. Default "Choose a colour". */
  open: string;
  /** Default "No colour". */
  none: string;
  /** A colour in words. Default: English ones, such as "dark vivid blue". `colorName` takes others. */
  name: (color: Color) => string;
  /** What a trigger says after its label. Default "dark vivid blue, #1d4ed8". */
  current: (name: string, value: string) => string;
  /** Default "Saturation". */
  saturation: string;
  /** Default "Brightness". */
  brightness: string;
  /** Default "Hue". */
  hue: string;
  /** Default "Opacity". */
  opacity: string;
  /** What a slider says: its number and the colour. Default "62%, dark vivid blue". */
  amount: (amount: string, name: string) => string;
  /** The text field. Default "Colour code". */
  code: string;
  /** The choice of hex, RGB, HSL or OKLCH. Default "Format". */
  format: string;
  /** Default "Red", "Green", "Blue", "Lightness" and "Chroma". */
  red: string;
  green: string;
  blue: string;
  lightness: string;
  chroma: string;
  /**
   * After a text that is no colour. `value` is the one that stays, `null` for none. Default "“blau”
   * is no colour. It is still #1d4ed8."
   */
  refused: (text: string, value: string | null) => string;
  /** Default "Pick a colour from the screen". */
  eyeDropper: string;
  /** Default "Swatches". */
  swatches: string;
  /** In words, what each level of contrast is good for. */
  contrast: (level: ColorPickerContrastLevel) => string;
}

const contrastWords: Record<ColorPickerContrastLevel, string> = {
  AAA: "Easy to read (AAA)",
  AA: "Good to read (AA)",
  large: "For large text only",
  fail: "Hard to read",
};

const defaultLabels: ColorPickerLabels = {
  open: "Choose a colour",
  none: "No colour",
  name: colorName,
  current: (name, value) => `${name}, ${value}`,
  saturation: "Saturation",
  brightness: "Brightness",
  hue: "Hue",
  opacity: "Opacity",
  amount: (amount, name) => `${amount}, ${name}`,
  code: "Colour code",
  format: "Format",
  red: "Red",
  green: "Green",
  blue: "Blue",
  lightness: "Lightness",
  chroma: "Chroma",
  refused: (text, value) =>
    value === null ? `“${text}” is no colour.` : `“${text}” is no colour. It is still ${value}.`,
  eyeDropper: "Pick a colour from the screen",
  swatches: "Swatches",
  contrast: (level) => contrastWords[level],
};

export interface ColorPickerChangeDetails {
  /** What changed it. `cancel` puts back the colour from before a drag, after Escape. */
  reason: "drag" | "keyboard" | "input" | "swatch" | "eye-dropper" | "cancel";
  event: Event | undefined;
}

export interface ColorPickerOwnProps {
  /** The colour, in any form CSS knows. `null` is none. */
  value?: string | null | undefined;
  /** The colour at the start, and after a form's reset. Default `null`. */
  defaultValue?: string | null | undefined;
  /**
   * Runs with every new colour, written in `format`: many times while something is dragged. `null`
   * comes from an emptied ColorField, and from a drag called off that began without a colour.
   */
  onValueChange?: ((value: string | null, details: ColorPickerChangeDetails) => void) | undefined;
  /** Runs once at the end of a drag, of a key press or of typing: the moment to save. */
  onValueCommitted?: ((value: string | null) => void) | undefined;
  /** How the value is written. People may look at it in another one. Default `"hex"`. */
  format?: ColorFormat | undefined;
  /** Lets colours be see-through. Without it, what is pasted loses its opacity. Default `false`. */
  alpha?: boolean | undefined;
  /** Whether the popup is open. */
  open?: boolean | undefined;
  /** Default `false`. */
  defaultOpen?: boolean | undefined;
  /** Runs when the popup wants to open or close. */
  onOpenChange?: PopoverProps["onOpenChange"] | undefined;
  /** The words, for another language. */
  labels?: Partial<ColorPickerLabels> | undefined;
  /** The name in the form's data. */
  name?: string | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** Holds the form back until there is a colour. Default `false`. */
  required?: boolean | undefined;
  disabled?: boolean | undefined;
  /** Shows everything and changes nothing. Default `false`. */
  readOnly?: boolean | undefined;
}

export type ColorPickerProps = ColorPickerOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof ColorPickerOwnProps>;

interface Snapshot {
  value: string | null;
  color: Color;
  unsaved: boolean;
}

interface Picker {
  value: string | null;
  /** The colour, or where the picker begins while there is none. It has a hue in black and grey too. */
  color: Color;
  /** The newest one, also before it is drawn. */
  latest: () => Color;
  set: (color: AnyColor, reason: ColorPickerChangeDetails["reason"], event?: Event) => void;
  clear: (event?: Event) => void;
  commit: () => void;
  snapshot: () => Snapshot;
  restore: (to: Snapshot, event?: Event) => void;
  format: ColorFormat;
  alpha: boolean;
  readOnly: boolean;
  labels: ColorPickerLabels;
  field: FormValueField;
  /** How the whole is named, for its trigger, its field and its popup. */
  label: string | undefined;
  labelledBy: string | undefined;
  describedBy: string | undefined;
  popup: RefObject<HTMLDivElement | null>;
  setHasTrigger: (has: boolean) => void;
}

const PickerContext = createContext<Picker | null>(null);

function usePicker(part: string): Picker {
  const picker = useContext(PickerContext);
  if (!picker) throw new Error(`Glowyx UI: ${part} belongs in a ColorPicker.`);
  return picker;
}

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), max);
/** What tells two colours apart: a screen shows no finer steps. */
const sameColor = (a: Color, b: Color) => formatColor(a) === formatColor(b);

/** Black, grey and white have no hue to give, so the one on the slider stays. */
const keepHue = (next: Color, { h }: Color): Color =>
  next.s === 0 || next.v === 0 ? { ...next, h } : next;

/** Where a picker without a colour begins: any hue then shows at once. */
const start: Color = { space: "hsv", h: 0, s: 1, v: 1, alpha: 1 };

/**
 * Holds a colour, and everything one chooses it with: a ColorPickerTrigger and ColorPickerContent
 * for a popup, or the parts straight on the page. For a form there is the ready-made ColorField.
 *
 * `className`, `ref` and the rest of the props go to the element around it, `aria-label`,
 * `aria-labelledby` and `aria-describedby` to the control in it.
 */
export const ColorPicker = forwardRef<HTMLDivElement, ColorPickerProps>(function ColorPicker(
  {
    value: valueProp,
    defaultValue = null,
    onValueChange,
    onValueCommitted,
    format = "hex",
    alpha = false,
    open,
    defaultOpen,
    onOpenChange,
    labels: ownLabels,
    name,
    form,
    required,
    disabled,
    readOnly = false,
    className,
    children,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": ariaDescribedBy,
    ...props
  },
  forwardedRef,
) {
  const { key, ref: resetRef } = useFormReset(forwardedRef);
  const root = useRef<HTMLDivElement>(null);
  const ref = useMergedRefs(root, resetRef);
  const [value, setValue] = useResetValue<string | null>(key, valueProp, defaultValue);

  // The text of black says nothing of the hue somebody came from. So the colour is kept beside it,
  // for as long as both are the same.
  const [kept, setKept] = useState<Color | null>(null);
  const read = value === null ? null : parseColor(value);
  const given = read && !alpha ? { ...read, alpha: 1 } : read;
  const color = kept && (!given || sameColor(kept, given)) ? kept : (given ?? start);

  const latest = useRef({ value, color, unsaved: false });
  useIsomorphicLayoutEffect(() => {
    latest.current = { ...latest.current, value, color };
  });

  const change = (next: string | null, color: Color, details: ColorPickerChangeDetails) => {
    const { value: before } = latest.current;
    latest.current = { value: next, color, unsaved: next !== before || latest.current.unsaved };
    setKept(color);
    if (next === before) return;
    setValue(next);
    onValueChange?.(next, details);
  };
  const set = useStableCallback<Parameters<Picker["set"]>, void>((next, reason, event) => {
    const hsv = convertColor(next, "hsv");
    const color = alpha ? hsv : { ...hsv, alpha: 1 };
    change(formatColor(color, format), color, { reason, event });
  });
  const commit = useStableCallback(() => {
    if (!latest.current.unsaved) return;
    latest.current.unsaved = false;
    onValueCommitted?.(latest.current.value);
  });
  const clear = useStableCallback((event?: Event) => {
    change(null, latest.current.color, { reason: "input", event });
    commit();
  });
  const restore = useStableCallback((to: Snapshot, event?: Event) => {
    change(to.value, to.color, { reason: "cancel", event });
    latest.current.unsaved = to.unsaved;
  });

  const labels = { ...defaultLabels, ...ownLabels };
  const [hasTrigger, setHasTrigger] = useState(false);
  const popup = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLElement>(null);
  useIsomorphicLayoutEffect(() => {
    const own = root.current;
    (first as { current: HTMLElement | null }).current =
      own?.querySelector<HTMLElement>("[data-slot=color-field-input]") ??
      own?.querySelector<HTMLElement>(
        ":is(button,input):not(:disabled,[aria-hidden=true],[tabindex='-1'])",
      ) ??
      null;
  });

  return (
    <div
      ref={ref}
      data-slot="color-picker"
      className={cn(
        "relative max-w-full",
        hasTrigger ? "w-fit" : "w-(--glowyx-color-picker-width,--spacing(64))",
        className,
      )}
      {...props}
    >
      <FormValue
        value={value}
        name={name}
        form={form}
        required={required}
        disabled={disabled}
        readOnly={readOnly}
        focusRef={first}
      >
        {(field) => {
          const labelledBy = ariaLabelledBy ?? (ariaLabel ? undefined : field["aria-labelledby"]);
          const describedBy =
            [ariaDescribedBy, field["aria-describedby"]].filter(Boolean).join(" ") || undefined;
          return (
            <PickerContext.Provider
              value={{
                ...{ value, color, set, clear, commit, restore, format, alpha, readOnly, field },
                ...{ popup, setHasTrigger, labelledBy, describedBy, label: ariaLabel },
                latest: () => latest.current.color,
                snapshot: () => ({ ...latest.current }),
                labels,
              }}
            >
              <Popover
                open={open}
                defaultOpen={defaultOpen}
                onOpenChange={(open, details) => {
                  onOpenChange?.(open, details);
                  // What was typed or moved last may lose its focus without a word.
                  if (!open) commit();
                }}
              >
                {/* A Field of its own: the inputs in here aren't the control of the one around it. */}
                <BaseField.Root disabled={field.disabled} render={contentsOnly}>
                  {/* biome-ignore lint/a11y/noStaticElementInteractions: it only hears that the focus came and went */}
                  <div
                    data-slot="color-picker-parts"
                    role={hasTrigger ? undefined : "group"}
                    data-disabled={field.disabled ? "" : undefined}
                    data-readonly={readOnly ? "" : undefined}
                    data-invalid={field.invalid ? "" : undefined}
                    // With a trigger, that one is the control.
                    {...(!hasTrigger && {
                      id: field.id,
                      "aria-label": ariaLabel ?? (labelledBy ? undefined : labels.open),
                      "aria-labelledby": labelledBy,
                      "aria-describedby": describedBy,
                      "aria-disabled": field.disabled || undefined,
                    })}
                    onFocus={field.onFocus}
                    onBlur={(event) => {
                      // The popup belongs to the field, though it stands elsewhere in the page.
                      if (!popup.current?.contains(event.relatedTarget)) field.onBlur(event);
                    }}
                    className="flex min-w-0 flex-col gap-(--glowyx-color-picker-gap,--spacing(3)) forced-colors:data-disabled:text-[GrayText]"
                  >
                    {children ?? <StandardParts />}
                  </div>
                </BaseField.Root>
              </Popover>
            </PickerContext.Provider>
          );
        }}
      </FormValue>
    </div>
  );
});

/** What a picker has when nobody says otherwise. */
function StandardParts() {
  return (
    <>
      <ColorPickerArea />
      <div data-slot="color-picker-sliders" className="flex items-center gap-2">
        <ColorPickerEyeDropper />
        <div data-slot="color-picker-tracks" className="flex min-w-0 flex-1 flex-col gap-1">
          <ColorPickerHue />
          <ColorPickerAlpha />
        </div>
      </div>
      <ColorPickerInput />
    </>
  );
}

// ---- The popup.

/** The name, the words and the state of what opens the popup. */
function useTrigger(part: string) {
  const picker = usePicker(part);
  const { setHasTrigger, labels, value, color, label, labelledBy } = picker;
  const id = useId();
  useIsomorphicLayoutEffect(() => {
    setHasTrigger(true);
    return () => setHasTrigger(false);
  }, [setHasTrigger]);
  // What we can't read, such as a variable of the page, has no name.
  const words =
    value === null
      ? labels.none
      : parseColor(value)
        ? labels.current(labels.name(color), value)
        : value;
  return {
    picker,
    words,
    wordsId: id,
    named: labelledBy
      ? { "aria-labelledby": `${labelledBy} ${id}` }
      : { "aria-label": `${label ?? labels.open}, ${words}` },
  };
}

const swatchSizes = { sm: "size-5", md: "size-6", lg: "size-7" };
const squares = { sm: "w-8", md: "w-10", lg: "w-11" };

/** The colour as it is now. */
function Sample({ className }: { className: string }) {
  const { value } = usePicker("ColorPickerTrigger");
  return (
    <ColorSwatch
      shape="square"
      color={value ?? undefined}
      name=""
      className={cn(className, value === null && "border border-input border-dashed bg-none!")}
    />
  );
}

export interface ColorPickerTriggerOwnProps {
  /** The height, as Button's: 32, 40 or 44px. Default `"md"`. */
  size?: FieldSize | undefined;
  /** A border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** A square with the colour alone. Its name still says which one it is. Default `false`. */
  swatchOnly?: boolean | undefined;
}

export type ColorPickerTriggerProps = Omit<PopoverTriggerProps, "className"> & {
  className?: string | undefined;
} & ColorPickerTriggerOwnProps;

/** The button that opens the popup: the colour, and how it is written. `children` take the place of the text. */
export const ColorPickerTrigger = forwardRef<HTMLButtonElement, ColorPickerTriggerProps>(
  function ColorPickerTrigger(
    { size = "md", variant: ownVariant, swatchOnly = false, className, children, ...props },
    ref,
  ) {
    const inherited = useContext(FieldVariantContext);
    const variant = ownVariant ?? inherited;
    const { picker, words, wordsId, named } = useTrigger("ColorPickerTrigger");
    const { field, value, labels, readOnly, describedBy } = picker;
    return (
      <PopoverTrigger
        ref={ref}
        id={field.id}
        disabled={field.disabled}
        {...named}
        aria-describedby={describedBy}
        data-slot="color-picker-trigger"
        data-size={size}
        data-variant={variant}
        data-invalid={field.invalid ? "" : undefined}
        data-readonly={readOnly ? "" : undefined}
        className={cn(
          "relative inline-flex max-w-full cursor-(--glowyx-cursor-action,pointer) items-center gap-2 text-start",
          fieldClasses.box,
          fieldClasses.states,
          fieldClasses.height[size],
          fieldClasses.text[size],
          fieldVariants[variant],
          swatchOnly ? cn("justify-center p-0", squares[size]) : cn("w-auto ps-2", padEnd[size]),
          className,
        )}
        {...props}
      >
        <Sample className={swatchSizes[size]} />
        {!swatchOnly && (
          <span
            data-slot="color-picker-value"
            // From right to left, "#ff0000" would have its sign at the wrong end.
            dir={value !== null && children == null ? "ltr" : undefined}
            className={cn(
              "min-w-0 truncate tabular-nums",
              value === null && "text-muted-foreground",
            )}
          >
            {children ?? value ?? labels.none}
          </span>
        )}
        <span hidden id={wordsId}>
          {words}
        </span>
      </PopoverTrigger>
    );
  },
);
const padEnd = { sm: "pe-2.5", md: "pe-3", lg: "pe-4" };

export type ColorPickerContentProps = PopoverContentProps;

/** The popup. Without children it has the area, the sliders and the text field. */
export const ColorPickerContent = forwardRef<HTMLDivElement, ColorPickerContentProps>(
  function ColorPickerContent({ className, children, align = "start", ...props }, forwardedRef) {
    const { popup, labels, label, labelledBy } = usePicker("ColorPickerContent");
    const ref = useMergedRefs(popup as RefObject<HTMLDivElement>, forwardedRef);
    return (
      <PopoverContent
        ref={ref}
        align={align}
        aria-label={labelledBy ? undefined : (label ?? labels.open)}
        aria-labelledby={labelledBy}
        data-slot="color-picker-content"
        className={mergeClassName(
          "w-(--glowyx-color-picker-width,--spacing(64)) gap-(--glowyx-color-picker-gap,--spacing(3)) p-3 max-sm:w-(--available-width)",
          className,
        )}
        {...props}
      >
        {children ?? <StandardParts />}
      </PopoverContent>
    );
  },
);

// ---- Dragging and keys.

const chequers = "repeating-conic-gradient(#fff 0 25%, #ccc 0 50%) 0 0 / 0.5rem 0.5rem";
// Colours run in the direction of reading, as the thumb does.
const toEnd = "[--glowyx-color-picker-end:right] rtl:[--glowyx-color-picker-end:left]";

const thumbClasses = [
  "pointer-events-none absolute z-10 -ms-2.5 size-5 rounded-full forced-color-adjust-none",
  // Two rings, white and dark, so that one of them is seen on any colour.
  "border-[3px] border-white shadow-[0_0_0_1px_rgb(0_0_0/0.55),inset_0_0_0_1px_rgb(0_0_0/0.35)]",
  "group-has-[:focus-visible]/drag:outline-(length:--glowyx-ring-width,3px) group-has-[:focus-visible]/drag:outline-ring group-has-[:focus-visible]/drag:outline-offset-2 group-has-[:focus-visible]/drag:outline-solid",
  "forced-colors:group-has-[:focus-visible]/drag:outline-[Highlight]",
].join(" ");
// It lies over the whole, so that a screen reader's frame and a tap of its own are in the right place.
const rangeClasses =
  "pointer-events-none absolute inset-0 m-0 size-full cursor-[inherit] appearance-none opacity-0";

/** What a pointer does in the area and on a track, up to the one commit at its end. */
function useColorDrag(
  axis: "x" | "both",
  to: (point: PointerDragPoint, color: Color) => Color,
  input: { current: HTMLInputElement | null },
) {
  const { set, latest, commit, snapshot, restore, field, readOnly } = usePicker("ColorPickerArea");
  const before = useRef<Snapshot | null>(null);
  const drag = usePointerDrag({
    axis,
    disabled: field.disabled || readOnly,
    onStart: () => {
      before.current = snapshot();
      // The keys go on from here.
      input.current?.focus({ preventScroll: true });
    },
    // The browser sends one move for each frame, however fast the mouse is.
    onMove: (point) => set(to(point, latest()), "drag", point.event),
    onEnd: ({ canceled, event }) => {
      if (canceled && before.current) restore(before.current, event);
      else commit();
    },
  });
  return drag;
}

/** How far a key goes, in steps: `x` along the text and `y` up. */
function readKey(event: KeyboardEvent<HTMLElement>): { x: number; y: number } | null {
  if (event.altKey || event.ctrlKey || event.metaKey) return null;
  const far = event.shiftKey ? 10 : 1;
  const forward = getComputedStyle(event.currentTarget).direction === "rtl" ? -far : far;
  const ways: Record<string, { x: number; y: number }> = {
    ArrowRight: { x: forward, y: 0 },
    ArrowLeft: { x: -forward, y: 0 },
    ArrowUp: { x: 0, y: far },
    ArrowDown: { x: 0, y: -far },
    PageUp: { x: 0, y: 10 },
    PageDown: { x: 0, y: -10 },
  };
  return ways[event.key] ?? null;
}

type PartProps = Omit<ComponentPropsWithoutRef<"div">, "children">;

export type ColorPickerAreaProps = PartProps;

/** Saturation along the text and brightness upwards, for the hue of ColorPickerHue. */
export const ColorPickerArea = forwardRef<HTMLDivElement, ColorPickerAreaProps>(
  function ColorPickerArea({ className, style, ...props }, ref) {
    const picker = usePicker("ColorPickerArea");
    const { color, set, latest, commit, labels, field, readOnly } = picker;
    const saturation = useRef<HTMLInputElement>(null);
    const brightness = useRef<HTMLInputElement>(null);
    // One stop of the Tab key, on the slider that was used last.
    const [axis, setAxis] = useState<"s" | "v">("s");
    const { style: dragStyle, ...drag } = useColorDrag(
      "both",
      ({ x, y }, color) => ({ ...color, s: x, v: 1 - y }),
      axis === "s" ? saturation : brightness,
    );

    const move = (event: KeyboardEvent<HTMLInputElement>, own: "s" | "v") => {
      const key = readKey(event);
      const end = event.key === "Home" ? 0 : event.key === "End" ? 1 : null;
      if (!key && end === null) return;
      event.preventDefault();
      const on = key ? (key.x ? "s" : "v") : own;
      const from = latest();
      const next = end ?? clamp(Math.round(from[on] * 100) + (key?.x || key?.y || 0), 100) / 100;
      set({ ...from, [on]: next }, "keyboard", event.nativeEvent);
      // The slider that has the focus is the one that is read out.
      if (on === own) return;
      const other = event.currentTarget.parentElement?.querySelector<HTMLElement>(
        `[data-slot=color-picker-${on === "s" ? "saturation" : "brightness"}]`,
      );
      other?.focus();
    };

    const slider = (own: "s" | "v"): InputHTMLAttributes<HTMLInputElement> => {
      const amount = Math.round(color[own] * 100);
      return {
        type: "range",
        min: 0,
        max: 100,
        value: amount,
        tabIndex: axis === own ? 0 : -1,
        disabled: field.disabled,
        "aria-readonly": readOnly || undefined,
        "aria-label": own === "s" ? labels.saturation : labels.brightness,
        "aria-orientation": own === "s" ? undefined : "vertical",
        "aria-valuetext": labels.amount(`${amount}%`, labels.name(color)),
        className: rangeClasses,
        onFocus: () => setAxis(own),
        onKeyDown: (event) => {
          if (!readOnly) move(event, own);
          else if (event.key !== "Tab") event.preventDefault();
        },
        // How a screen reader on a phone moves it.
        onChange: (event) => {
          if (readOnly) return;
          const next = Number(event.currentTarget.value) / 100;
          set({ ...latest(), [own]: next }, "keyboard", event.nativeEvent);
          // Each of its steps is a change of its own, without a key that comes up.
          commit();
        },
        onKeyUp: commit,
        onBlur: commit,
      };
    };

    return (
      <div
        ref={ref}
        data-slot="color-picker-area"
        // A finger that drags in it moves the thumb, and not a drawer around it.
        data-base-ui-swipe-ignore=""
        className={cn(
          "group/drag relative h-(--glowyx-color-picker-height,--spacing(36)) w-full rounded-(--glowyx-color-picker-radius,--theme(--radius-md)) forced-color-adjust-none inset-ring inset-ring-foreground/15 [print-color-adjust:exact]",
          field.disabled ? "opacity-50" : !readOnly && "cursor-crosshair",
          toEnd,
          className,
        )}
        {...props}
        {...drag}
        style={{
          background: `linear-gradient(to top, #000, transparent), linear-gradient(to var(--glowyx-color-picker-end), #fff, transparent), hsl(${color.h} 100% 50%)`,
          ...dragStyle,
          ...style,
        }}
      >
        <input ref={saturation} data-slot="color-picker-saturation" {...slider("s")} />
        <input ref={brightness} data-slot="color-picker-brightness" {...slider("v")} />
        <span
          aria-hidden="true"
          data-slot="color-picker-thumb"
          className={cn(thumbClasses, "-mt-2.5")}
          style={{
            insetInlineStart: `${color.s * 100}%`,
            top: `${(1 - color.v) * 100}%`,
            background: formatColor({ ...color, alpha: 1 }),
          }}
        />
      </div>
    );
  },
);

interface TrackProps extends PartProps {
  slot: string;
  label: string;
  /** The value now, from 0 to `max`. */
  amount: number;
  max: number;
  valueText: string;
  to: (amount: number, color: Color) => Color;
  background: string;
  thumb: string;
}

/** One slider: hue or opacity. Its colours begin and end where the thumb does, half of it from the edge. */
const Track = forwardRef<HTMLDivElement, TrackProps>(function Track(
  { slot, label, amount, max, valueText, to, background, thumb, className, ...props },
  ref,
) {
  const { set, latest, commit, field, readOnly } = usePicker("ColorPickerHue");
  const input = useRef<HTMLInputElement>(null);
  const { style, ...drag } = useColorDrag("x", ({ x }, color) => to(x * max, color), input);
  return (
    <div
      ref={ref}
      data-slot={slot}
      data-base-ui-swipe-ignore="x"
      className={cn(
        "group/drag relative flex h-6 w-full items-center",
        field.disabled && "opacity-50",
        toEnd,
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        data-slot={`${slot}-track`}
        className="absolute inset-x-0 h-3 rounded-full forced-color-adjust-none inset-ring inset-ring-foreground/15 [print-color-adjust:exact]"
        style={{ background }}
      />
      <div
        data-slot={`${slot}-control`}
        className={cn(
          "relative mx-2.5 h-full flex-1 before:absolute before:-inset-x-2.5 before:inset-y-0",
          !readOnly && !field.disabled && "cursor-(--glowyx-cursor-action,pointer)",
        )}
        {...drag}
        style={style}
      >
        <input
          ref={input}
          type="range"
          min={0}
          max={max}
          value={Math.round(amount)}
          disabled={field.disabled}
          aria-readonly={readOnly || undefined}
          aria-label={label}
          aria-valuetext={valueText}
          data-slot={`${slot}-input`}
          className={rangeClasses}
          onKeyDown={(event) => {
            const key = readKey(event);
            const end = event.key === "Home" ? 0 : event.key === "End" ? max : null;
            if (!key && end === null) return;
            event.preventDefault();
            if (readOnly) return;
            const next = end ?? clamp(Math.round(amount) + (key?.x || key?.y || 0), max);
            set(to(next, latest()), "keyboard", event.nativeEvent);
          }}
          onChange={(event) => {
            if (readOnly) return;
            set(to(Number(event.currentTarget.value), latest()), "keyboard", event.nativeEvent);
            commit();
          }}
          onKeyUp={commit}
          onBlur={commit}
        />
        <span
          aria-hidden="true"
          data-slot="color-picker-thumb"
          className={cn(thumbClasses, "top-1/2 -mt-2.5")}
          style={{ insetInlineStart: `${(amount / max) * 100}%`, background: thumb }}
        />
      </div>
    </div>
  );
});

const spread = (colors: readonly string[]) =>
  `linear-gradient(to var(--glowyx-color-picker-end), ${colors
    .map((color, i) => `${color} calc(0.625rem + (100% - 1.25rem) * ${i / (colors.length - 1)})`)
    .join(", ")})`;
const hues = spread(["#f00", "#ff0", "#0f0", "#0ff", "#00f", "#f0f", "#f00"]);

export type ColorPickerHueProps = PartProps;

/** The hue, all the way round from red to red. */
export const ColorPickerHue = forwardRef<HTMLDivElement, ColorPickerHueProps>(
  function ColorPickerHue(props, ref) {
    const { color, labels } = usePicker("ColorPickerHue");
    const pure = { ...color, s: 1, v: 1, alpha: 1 };
    return (
      <Track
        ref={ref}
        {...props}
        slot="color-picker-hue"
        label={labels.hue}
        amount={color.h}
        max={360}
        valueText={labels.amount(`${Math.round(color.h)}°`, labels.name(pure))}
        to={(h, color) => ({ ...color, h })}
        background={hues}
        thumb={formatColor(pure)}
      />
    );
  },
);

export type ColorPickerAlphaProps = PartProps;

/** The opacity. It isn't there unless the ColorPicker has `alpha`. */
export const ColorPickerAlpha = forwardRef<HTMLDivElement, ColorPickerAlphaProps>(
  function ColorPickerAlpha(props, ref) {
    const { color, labels, alpha } = usePicker("ColorPickerAlpha");
    if (!alpha) return null;
    const amount = color.alpha * 100;
    const solid = formatColor({ ...color, alpha: 1 });
    return (
      <Track
        ref={ref}
        {...props}
        slot="color-picker-alpha"
        label={labels.opacity}
        amount={amount}
        max={100}
        valueText={labels.amount(`${Math.round(amount)}%`, labels.name(color))}
        to={(amount, color) => ({ ...color, alpha: Math.round(amount) / 100 })}
        background={`${spread([formatColor({ ...color, alpha: 0 }), solid])}, ${chequers}`}
        // On white, as the track is.
        thumb={`linear-gradient(${formatColor(color)}, ${formatColor(color)}), #fff`}
      />
    );
  },
);

// ---- Typing.

/** A text that can't be the beginning of another colour: `#1d4` may become `#1d4ed8`, and `red` more. */
const isWhole = (text: string) => /^#?(?:[\da-f]{6}|[\da-f]{8})$|\)$/i.test(text.trim());

/** What the text field of a picker and of ColorField do alike. */
function useColorText(format: ColorFormat, canBeEmpty: boolean) {
  const picker = usePicker("ColorPickerInput");
  const { value, color, set, clear, commit, latest, labels, field, readOnly } = picker;
  const { announce, region } = useAnnounce();
  const [draft, setDraft] = useState<string | null>(null);
  /** The message, and the value it was said at: another one ends it. */
  const [notice, setNotice] = useState<{ text: string; at: string | null } | null>(null);
  // What we can't read, such as a variable of the page, is shown as it is.
  const written =
    value === null ? "" : parseColor(value) || value === "" ? formatColor(color, format) : value;

  const take = (text: string, event: Event) => {
    const next = parseColor(text);
    if (!next) return false;
    set(keepHue(next, latest()), "input", event);
    return true;
  };
  /** Says whether the text could be used. */
  const finish = (event: Event): boolean => {
    if (draft === null) return true;
    setDraft(null);
    if (!draft.trim()) {
      if (canBeEmpty) clear(event);
      return true;
    }
    if (take(draft, event)) {
      commit();
      return true;
    }
    const text = labels.refused(draft.trim(), written || null);
    setNotice({ text, at: value });
    announce(text);
    return false;
  };

  const message = notice?.at === value && draft === null ? notice.text : null;
  return {
    input: {
      value: draft ?? written,
      disabled: field.disabled,
      readOnly,
      dir: "ltr",
      autoComplete: "off",
      autoCapitalize: "none",
      autoCorrect: "off",
      spellCheck: false,
      onChange: (event) => {
        const text = event.currentTarget.value;
        setDraft(text);
        setNotice(null);
        if (isWhole(text)) take(text, event.nativeEvent);
      },
      onBlur: (event) => void finish(event.nativeEvent),
      onKeyDown: (event) => {
        if (event.nativeEvent.isComposing) return;
        // What is wrong isn't sent with the form.
        if (event.key === "Enter" && !finish(event.nativeEvent)) event.preventDefault();
      },
    } satisfies InputHTMLAttributes<HTMLInputElement>,
    message: (
      <>
        {message && (
          <p
            data-slot="color-picker-message"
            className="wrap-anywhere text-muted-foreground text-xs/snug"
          >
            {message}
          </p>
        )}
        {region}
      </>
    ),
  };
}

interface Channel {
  key: string;
  /** What stands below the field. */
  sign: string;
  label: string;
  max: number;
  step: number;
  /** What the number is of the channel's own: a percentage is a hundredth. */
  unit: number;
}

function channelsOf(format: ColorFormat, alpha: boolean, labels: ColorPickerLabels): Channel[] {
  const channel = (key: string, label: string, max: number, step = 1, unit = 1): Channel => ({
    ...{ key, label, max, step, unit },
    sign: key === "alpha" ? "A" : key.toUpperCase(),
  });
  const percent = (key: string, label: string) => channel(key, label, 100, 1, 0.01);
  const list = {
    hex: [],
    rgb: [
      channel("r", labels.red, 255),
      channel("g", labels.green, 255),
      channel("b", labels.blue, 255),
    ],
    hsl: [
      channel("h", labels.hue, 360),
      percent("s", labels.saturation),
      percent("l", labels.lightness),
    ],
    oklch: [
      percent("l", labels.lightness),
      channel("c", labels.chroma, 0.4, 0.01),
      channel("h", labels.hue, 360),
    ],
  }[format];
  return alpha && list.length > 0 ? [...list, percent("alpha", labels.opacity)] : list;
}

/** One number of a colour. */
function ChannelInput({ channel, format }: { channel: Channel; format: ColorFormat }) {
  const { value, color, set, commit, latest, field, readOnly } = usePicker("ColorPickerInput");
  const [draft, setDraft] = useState<string | null>(null);
  const { key, sign, label, max, step, unit } = channel;
  const read = (color: Color) =>
    (convertColor(color, format as "rgb") as unknown as Record<string, number>)[key] ?? 0;
  const digits = step < 1 ? 3 : 0;
  const shown = value === null ? "" : String(Number((read(color) / unit).toFixed(digits)));

  const write = (number: number, event: Event) => {
    const from = convertColor(latest(), format as "rgb");
    const next = convertColor({ ...from, [key]: clamp(number, max) * unit } as AnyColor, "hsv");
    set(key === "h" ? next : keepHue(next, latest()), "input", event);
  };
  const typed = () => Number.parseFloat(asciiDigits(draft ?? "").replace(",", "."));
  const finish = (event: Event) => {
    if (draft === null) return;
    setDraft(null);
    const number = typed();
    if (!Number.isNaN(number)) write(number, event);
    commit();
  };
  return (
    <label
      data-slot="color-picker-channel"
      className={cn(
        "flex min-w-0 flex-1 flex-col items-center gap-1 text-muted-foreground text-xs",
        // Room for 0.173.
        digits > 0 && "flex-[1.4]",
      )}
    >
      <input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        data-slot="color-picker-channel-input"
        aria-label={label}
        value={draft ?? shown}
        disabled={field.disabled}
        readOnly={readOnly}
        onChange={(event) => setDraft(event.currentTarget.value)}
        onFocus={(event) => event.currentTarget.select()}
        onBlur={(event) => finish(event.nativeEvent)}
        onKeyUp={(event) => {
          if (event.key.startsWith("Arrow")) commit();
        }}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing || readOnly) return;
          if (event.key === "Enter") finish(event.nativeEvent);
          if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
          event.preventDefault();
          const by = (event.key === "ArrowUp" ? step : -step) * (event.shiftKey ? 10 : 1);
          // From what was just typed, as in any number field.
          const from = typed();
          setDraft(null);
          write((Number.isNaN(from) ? Number(shown) : from) + by, event.nativeEvent);
        }}
        className={cn(
          fieldClasses.box,
          fieldClasses.states,
          fieldClasses.text.sm,
          "h-8 px-0.5 text-center text-foreground tabular-nums",
        )}
      />
      <span aria-hidden="true" data-slot="color-picker-channel-sign">
        {sign}
      </span>
    </label>
  );
}

const formats: readonly ColorFormat[] = ["hex", "rgb", "hsl", "oklch"];

export interface ColorPickerInputOwnProps {
  /** A field for each number, such as red, green and blue. Hex stays one text. Default `false`. */
  channels?: boolean | undefined;
  /** Lets people see the colour in another format. The value keeps the picker's own. Default `true`. */
  showFormat?: boolean | undefined;
}

export type ColorPickerInputProps = PartProps & ColorPickerInputOwnProps;

/**
 * The colour as text. It takes hex, also without `#`, `rgb()`, `hsl()`, `oklch()` and the names of
 * CSS, whatever format it shows. A text that is no colour goes back when the field is left.
 */
export const ColorPickerInput = forwardRef<HTMLDivElement, ColorPickerInputProps>(
  function ColorPickerInput({ channels = false, showFormat = true, className, ...props }, ref) {
    const { format: own, alpha, labels, field } = usePicker("ColorPickerInput");
    // Until somebody chooses one, it is the picker's, which may change.
    const [chosen, setChosen] = useState<ColorFormat | null>(null);
    const format = chosen ?? own;
    const { input, message } = useColorText(format, false);
    const numbers = channels ? channelsOf(format, alpha, labels) : [];
    const choice = showFormat && (
      <NativeSelect
        size="sm"
        aria-label={labels.format}
        disabled={field.disabled}
        value={format}
        onValueChange={(next) => setChosen(next as ColorFormat)}
        className={numbers.length > 0 ? "w-22 shrink-0" : undefined}
      >
        {formats.map((format) => (
          <option key={format} value={format}>
            {format.toUpperCase()}
          </option>
        ))}
      </NativeSelect>
    );
    return (
      <div
        ref={ref}
        data-slot="color-picker-input"
        className={cn("relative flex min-w-0 flex-col gap-1.5", className)}
        {...props}
      >
        {numbers.length > 0 ? (
          <div
            data-slot="color-picker-channels"
            className="flex flex-wrap items-start gap-2"
            // Red comes first in every language.
            dir="ltr"
          >
            {choice}
            <div
              data-slot="color-picker-numbers"
              // With an opacity they go below the format.
              className={cn("flex flex-1 gap-1.5", numbers.length > 3 ? "min-w-44" : "min-w-32")}
            >
              {numbers.map((channel) => (
                <ChannelInput key={`${format}-${channel.key}`} channel={channel} format={format} />
              ))}
            </div>
          </div>
        ) : (
          <InputGroup size="sm" disabled={field.disabled} readOnly={input.readOnly}>
            <InputGroupInput
              aria-label={labels.code}
              className="tabular-nums rtl:text-end"
              {...input}
            />
            {choice && <InputGroupAddon align="end">{choice}</InputGroupAddon>}
          </InputGroup>
        )}
        {message}
      </div>
    );
  },
);

// ---- The rest of the parts.

export type ColorPickerSwatchesProps = Omit<
  ComponentPropsWithoutRef<typeof ColorSwatchPicker>,
  | keyof ColorSwatchPickerLook
  | "value"
  | "defaultValue"
  | "onValueChange"
  | "multiple"
  | "allowNone"
  | "name"
  | "form"
> &
  Pick<ColorSwatchPickerLook, "colors" | "shape" | "size" | "columns" | "showName">;

/** Colours to choose with one press: those of a brand, or the last ones. Up to about 40. */
export const ColorPickerSwatches = forwardRef<HTMLDivElement, ColorPickerSwatchesProps>(
  function ColorPickerSwatches({ colors, size = "sm", ...props }, ref) {
    const picker = usePicker("ColorPickerSwatches");
    const { value, color, alpha, set, latest, commit, labels, readOnly, field } = picker;
    const all = (
      colors as readonly (ColorSwatchPickerColor | { colors: readonly ColorSwatchPickerColor[] })[]
    ).flatMap((entry) => ("colors" in entry ? entry.colors : [entry]));
    const chosen = all.find((swatch) => {
      const known = value !== null && parseColor(swatch.value);
      return known && sameColor(alpha ? known : { ...known, alpha: 1 }, color);
    });
    return (
      <ColorSwatchPicker
        ref={ref}
        aria-label={labels.swatches}
        data-slot="color-picker-swatches"
        colors={colors}
        size={size}
        disabled={field.disabled}
        readOnly={readOnly}
        {...props}
        value={chosen?.value ?? null}
        onValueChange={(next: string, details) => {
          const color = parseColor(next);
          if (!color) return;
          set(keepHue(color, latest()), "swatch", details.event);
          commit();
        }}
      />
    );
  },
);

interface EyeDropperWindow {
  EyeDropper?:
    | (new () => {
        open: (options?: { signal?: AbortSignal }) => Promise<{ sRGBHex: string }>;
      })
    | undefined;
}
const nothing = () => () => {};
const hasDropper = () => "EyeDropper" in window;

export type ColorPickerEyeDropperProps = Omit<ButtonProps, "children" | "loading">;

/** Picks a colour from anywhere on the screen. Where the browser can't, it isn't there. */
export const ColorPickerEyeDropper = forwardRef<HTMLElement, ColorPickerEyeDropperProps>(
  function ColorPickerEyeDropper({ onClick, disabled, ...props }, ref) {
    const { set, commit, latest, labels, field, readOnly } = usePicker("ColorPickerEyeDropper");
    const known = useSyncExternalStore(nothing, hasDropper, () => false);
    const picking = useRef<AbortController | null>(null);
    useEffect(() => () => picking.current?.abort(), []);
    if (!known) return null;

    const pick = async () => {
      const { EyeDropper } = window as EyeDropperWindow;
      if (!EyeDropper || picking.current) return;
      const control = new AbortController();
      picking.current = control;
      try {
        const { sRGBHex } = await new EyeDropper().open({ signal: control.signal });
        const color = parseColor(sRGBHex);
        if (!color || control.signal.aborted) return;
        // A pixel has no opacity to give.
        set({ ...keepHue(color, latest()), alpha: latest().alpha }, "eye-dropper");
        commit();
      } catch {
        // Called off with Escape, which isn't a fault.
      } finally {
        picking.current = null;
      }
    };
    return (
      <Button
        ref={ref}
        variant="outline"
        size="icon-sm"
        aria-label={labels.eyeDropper}
        data-slot="color-picker-eye-dropper"
        disabled={disabled || field.disabled || readOnly}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) void pick();
        }}
        {...props}
      >
        <PipetteIcon aria-hidden="true" />
      </Button>
    );
  },
);

export interface ColorPickerContrastOwnProps {
  /** The colour that a text of the chosen one stands on. Default `"#ffffff"`. */
  against?: string | undefined;
  /** The language of the number. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
}

export type ColorPickerContrastProps = PartProps & ColorPickerContrastOwnProps;

const levelOf = (ratio: number): ColorPickerContrastLevel =>
  ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : ratio >= 3 ? "large" : "fail";

/** Says how well a text in this colour can be read, with a sample, its contrast and the level of WCAG. */
export const ColorPickerContrast = forwardRef<HTMLDivElement, ColorPickerContrastProps>(
  function ColorPickerContrast({ against = "#ffffff", locale, className, ...props }, ref) {
    const { color, labels, value, field } = usePicker("ColorPickerContrast");
    const language = useFormatLocale(locale);
    const { announce, region } = useAnnounce();
    const below = parseColor(against);
    // Down, never up: 4.499 isn't enough.
    const ratio = below ? Math.floor(contrastRatio(color, below) * 100) / 100 : 1;
    const level = levelOf(ratio);
    const words = labels.contrast(level);

    const said = useRef(level);
    useEffect(() => {
      if (said.current === level) return;
      said.current = level;
      announce(words);
    }, [level, words, announce]);

    // Of a colour that only the page knows, such as a variable, nothing can be said.
    if (value === null || !parseColor(value) || !below) return null;
    const Icon = level === "AAA" || level === "AA" ? CircleCheckIcon : CircleAlertIcon;
    return (
      <div
        ref={ref}
        data-slot="color-picker-contrast"
        data-level={level}
        className={cn(
          "relative flex items-center gap-2.5 text-xs/snug",
          field.disabled && "opacity-50 forced-colors:opacity-100",
          className,
        )}
        {...props}
      >
        <span
          aria-hidden="true"
          data-slot="color-picker-sample"
          className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border font-semibold text-sm forced-color-adjust-none [print-color-adjust:exact]"
          style={
            { color: formatColor(color), background: formatColor(below) } satisfies CSSProperties
          }
        >
          Aa
        </span>
        <span
          data-slot="color-picker-ratio"
          className="font-medium text-foreground tabular-nums"
          suppressHydrationWarning
        >
          {new Intl.NumberFormat(language, { minimumFractionDigits: 2 }).format(ratio)}:1
        </span>
        <span
          data-slot="color-picker-level"
          className="flex min-w-0 items-center gap-1 text-muted-foreground"
        >
          <Icon
            aria-hidden="true"
            data-slot="color-picker-level-icon"
            className={cn(
              "size-3.5 shrink-0",
              level === "fail" && "text-destructive",
              (level === "AAA" || level === "AA") && "text-success",
            )}
          />
          {words}
        </span>
        {region}
      </div>
    );
  },
);

// ---- The field for a form.

export interface ColorFieldOwnProps {
  /** The height and the text, as Input's: 32, 40 or 44px high. Default `"md"`. */
  size?: FieldSize | undefined;
  /** A border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** Colours to choose with one press, below the others in the popup. */
  swatches?: ColorSwatchPickerLook["colors"] | undefined;
  /** Shown while there is no colour. Default `"#000000"`. */
  placeholder?: string | undefined;
  /** The text input. */
  inputRef?: Ref<HTMLInputElement> | undefined;
}

export type ColorFieldProps = ColorPickerProps & ColorFieldOwnProps;

/**
 * A text input for a colour, with a swatch that opens the picker. An emptied one has no colour.
 * `children` take the place of what is in the popup.
 */
export const ColorField = forwardRef<HTMLDivElement, ColorFieldProps>(function ColorField(
  { size, variant, swatches, placeholder, inputRef, className, children, ...props },
  ref,
) {
  return (
    <ColorPicker ref={ref} className={cn("w-full", className)} {...props}>
      <FieldInput {...{ size, variant, placeholder, inputRef }}>
        {children ?? (
          <>
            <StandardParts />
            {swatches && <ColorPickerSwatches colors={swatches} />}
          </>
        )}
      </FieldInput>
    </ColorPicker>
  );
});

function FieldInput({
  size = "md",
  variant,
  placeholder = "#000000",
  inputRef,
  children,
}: Omit<ColorFieldOwnProps, "swatches"> & { children: ReactNode }) {
  const { picker, words, wordsId, named } = useTrigger("ColorField");
  const { field, format, readOnly, label, labelledBy, describedBy, labels } = picker;
  const { input, message } = useColorText(format, true);
  const frame = useRef<HTMLElement>(null);
  return (
    <div data-slot="color-field" className="flex min-w-0 flex-col gap-1.5">
      <InputGroup
        ref={frame}
        size={size}
        variant={variant}
        disabled={field.disabled}
        readOnly={readOnly}
      >
        <InputGroupAddon>
          <PopoverTrigger
            data-slot="color-field-trigger"
            {...named}
            render={<InputGroupButton iconOnly keepEnabled />}
          >
            <Sample className={size === "sm" ? "size-4.5" : "size-5"} />
            <span hidden id={wordsId}>
              {words}
            </span>
          </PopoverTrigger>
        </InputGroupAddon>
        <InputGroupInput
          ref={inputRef}
          id={field.id}
          data-slot="color-field-input"
          aria-label={labelledBy ? undefined : (label ?? labels.code)}
          aria-labelledby={labelledBy}
          aria-describedby={describedBy}
          aria-invalid={field["aria-invalid"]}
          aria-required={field["aria-required"]}
          placeholder={placeholder}
          className="tabular-nums rtl:text-end"
          {...input}
        />
      </InputGroup>
      {message}
      <ColorPickerContent anchor={frame as RefObject<HTMLElement>}>{children}</ColorPickerContent>
    </div>
  );
}
