"use client";

import { cn } from "cn";
import { CheckIcon } from "lucide-react";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { FieldVariantContext } from "../../hooks/field-variant-provider.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import { type FieldVariant, fieldVariants } from "../../lib/field-variants.js";
import { labelClasses } from "../../lib/label-classes.js";
import { Skeleton } from "./skeleton.js";

interface Row {
  size: FieldSize | undefined;
  variant: FieldVariant | undefined;
  /** Where the errors of all its frames go. */
  errors: HTMLElement | null;
}

const RowContext = createContext<Row | null>(null);

/** As high as an Input of the same size, and higher when what is inside needs it. */
const boxHeights: Record<FieldSize, string> = {
  sm: "min-h-(--glowyx-control-sm,--spacing(8)) gap-2 py-0.5",
  md: "min-h-(--glowyx-control-md,--spacing(10)) gap-2 py-1",
  lg: "min-h-(--glowyx-control-lg,--spacing(11)) gap-2.5 py-1",
};

/** An Input's states, told by props: nobody outside a frame of another site can see its focus. */
const boxStates = [
  "data-focused:border-ring data-focused:ring-(length:--glowyx-ring-width,3px) data-focused:ring-ring",
  "data-invalid:border-destructive data-invalid:ring-(length:--glowyx-ring-width,3px) data-invalid:ring-destructive/25",
  "data-focused:data-invalid:border-destructive data-focused:data-invalid:ring-destructive",
  "data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50",
  // Forced colours paint over the red and draw no ring.
  "forced-colors:data-invalid:border-2 forced-colors:data-invalid:border-dashed",
  "forced-colors:data-focused:outline-2 forced-colors:data-focused:outline-[Highlight]",
  "forced-colors:data-disabled:border-[GrayText] forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100",
].join(" ");

/** What answers a press by itself: the retry button of a notice, a help button at the end. */
const interactive = "a,button,input,select,textarea,summary,[tabindex],[contenteditable]";

const isThere = (node: ReactNode) => node != null && typeof node !== "boolean" && node !== "";

const errorClasses =
  "mt-1.5 block text-destructive text-sm wrap-break-word forced-colors:font-semibold";

export interface PaymentFieldFrameOwnProps {
  /** What the field asks for: "Card number". Your provider's own input needs the same name, set in its options. */
  label: ReactNode;
  /** The field inside has the focus. Set it from your provider's focus and blur events. Default `false`. */
  focused?: boolean | undefined;
  /** What was typed is wrong. Say it when the field is left, not at the first digit. Default: whether there is an `error`. */
  invalid?: boolean | undefined;
  /** What was typed is whole. A check fades in at the end, whose room is kept as soon as this is `true` or `false`. */
  complete?: boolean | undefined;
  /** Draws the field as out of use. Disable your provider's field as well. Default `false`. */
  disabled?: boolean | undefined;
  /** The provider's field is on its way: a grey line holds its place, and the height stays. Default `false`. */
  loading?: boolean | undefined;
  /** What is wrong, in words. It is shown below, and read out once when it appears. */
  error?: ReactNode | undefined;
  /** Stands in the place of the field, for one that didn't load: a sentence and a button to try again. It is read out when it appears. */
  notice?: ReactNode | undefined;
  /** Runs when the label or the room around the field is pressed. Move the focus into the field here. */
  onLabelPress?: (() => void) | undefined;
  /** Before the field, such as a Payment Mark. */
  start?: ReactNode | undefined;
  /** After the field. */
  end?: ReactNode | undefined;
  /** The height, as Input's: 32, 40 or 44px. Default `"md"`, or the row's. */
  size?: FieldSize | undefined;
  /** The look, as Input's. Default `"outline"`, or what the row or a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** The least height, for a provider's field with several lines. A number is in pixels. */
  minHeight?: number | string | undefined;
  /** What a screen reader says for the check. Default `"Complete"`. */
  completeLabel?: string | undefined;
  /** The element that your provider puts its field into. It stays on the page while `loading`. */
  children: ReactNode;
}

export type PaymentFieldFrameProps = PaymentFieldFrameOwnProps & Omit<PartProps<"div">, "children">;

/**
 * The label, the border and the message around a card field that belongs to your payment provider. It
 * has no input and no value: it never sees what is typed.
 */
export const PaymentFieldFrame = forwardRef<HTMLDivElement, PaymentFieldFrameProps>(
  function PaymentFieldFrame(
    {
      label,
      focused = false,
      error,
      invalid = isThere(error),
      complete,
      disabled = false,
      loading = false,
      notice,
      onLabelPress,
      start,
      end,
      size: ownSize,
      variant: ownVariant,
      minHeight,
      completeLabel = "Complete",
      children,
      ...props
    },
    ref,
  ) {
    const row = useContext(RowContext);
    const inherited = useContext(FieldVariantContext);
    const size = ownSize ?? row?.size ?? "md";
    const variant = ownVariant ?? row?.variant ?? inherited;
    const labelId = useId();
    const errorId = useId();
    const hasError = isThere(error);
    const hasNotice = isThere(notice);
    const covered = loading || hasNotice;
    const focusField = () => {
      if (!disabled && !covered) onLabelPress?.();
    };
    const isOurs = ({ target, currentTarget }: MouseEvent<HTMLElement>) => {
      // React sends presses here from a popup that a help button opened elsewhere on the page.
      if (!currentTarget.contains(target as Element)) return false;
      const taken = (target as Element).closest(interactive);
      return !taken || !currentTarget.contains(taken);
    };

    const message = hasError && (
      <span id={errorId} data-slot="payment-field-error" className={errorClasses}>
        {error}
      </span>
    );

    return usePart(
      "div",
      "payment-field-frame",
      cn(
        "relative flex min-w-0 flex-col",
        // In a row the borders lie on each other, and the one that says something lies on top.
        row && (focused ? "z-2" : invalid && "z-1"),
      ),
      {
        ...props,
        children: (
          <>
            {/* Not a label element: it can't reach into the provider's frame, and would lead nowhere. */}
            {/* biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/useKeyWithClickEvents: for a mouse; the keyboard goes to the field itself. */}
            <span
              id={labelId}
              data-slot="payment-field-label"
              data-disabled={disabled ? "" : undefined}
              onMouseDown={(event) => event.preventDefault()}
              onClick={focusField}
              className={
                row
                  ? "sr-only"
                  : cn(
                      labelClasses,
                      "wrap-break-word mb-1.5 cursor-default self-start data-disabled:opacity-50",
                    )
              }
            >
              {label}
            </span>
            {/* biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/useKeyWithClickEvents: as above, for the room around the field. */}
            <div
              data-slot="payment-field-box"
              data-focused={focused && !disabled ? "" : undefined}
              data-invalid={invalid ? "" : undefined}
              data-complete={complete ? "" : undefined}
              data-disabled={disabled ? "" : undefined}
              data-loading={loading ? "" : undefined}
              data-size={size}
              data-variant={variant}
              // Pressing beside the field would take the focus out of it.
              onMouseDown={(event) => isOurs(event) && event.preventDefault()}
              onClick={(event) => isOurs(event) && focusField()}
              style={minHeight === undefined ? undefined : { minHeight }}
              className={cn(
                "relative flex cursor-text items-center",
                fieldClasses.box,
                fieldClasses.padding[size],
                fieldClasses.text[size],
                boxHeights[size],
                boxStates,
                fieldVariants[variant],
                row && "flex-1 rounded-[inherit]",
                hasNotice && "cursor-default",
              )}
            >
              {isThere(start) && (
                <span data-slot="payment-field-start" className="flex shrink-0 items-center gap-1">
                  {start}
                </span>
              )}
              <div
                data-slot="payment-field-content"
                className="grid min-w-0 flex-1 items-center [&>*]:min-w-0 [&>*]:[grid-area:1/1]"
              >
                <div
                  data-slot="payment-field-mount"
                  className={cn(
                    // A frame whose colour scheme isn't its page's gets a white ground from the browser.
                    "[&_iframe]:[color-scheme:light]",
                    disabled && "pointer-events-none",
                    // Still laid out, since providers measure the place, but out of reach.
                    covered && "invisible",
                  )}
                >
                  {children}
                </div>
                {loading && !hasNotice && (
                  <Skeleton
                    data-slot="payment-field-skeleton"
                    className="h-[1em] w-3/5 max-w-40 bg-foreground/10"
                  />
                )}
                {/* Here from the start, as the messages below are. Empty, it lets presses through. */}
                <div
                  data-slot="payment-field-notice"
                  aria-live="polite"
                  className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-muted-foreground empty:pointer-events-none"
                >
                  {hasNotice && notice}
                </div>
              </div>
              {complete !== undefined && (
                <CheckIcon
                  data-slot="payment-field-check"
                  {...(complete && !covered
                    ? { role: "img", "aria-label": completeLabel }
                    : { "aria-hidden": true })}
                  className={cn(
                    "size-4 shrink-0 text-success transition-opacity duration-150 motion-reduce:transition-none forced-colors:text-[CanvasText]",
                    (!complete || covered) && "opacity-0",
                  )}
                />
              )}
              {isThere(end) && (
                <span data-slot="payment-field-end" className="flex shrink-0 items-center gap-1">
                  {end}
                </span>
              )}
            </div>
            {/* Here from the start, or a screen reader misses the first message that comes into it. */}
            {!row && (
              <div data-slot="payment-field-messages" aria-live="polite">
                {message}
              </div>
            )}
            {/* In an element that is always there, so that the messages keep the order of the fields. */}
            {row?.errors && createPortal(<div>{message}</div>, row.errors)}
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
      {
        role: "group",
        "aria-labelledby": labelId,
        "aria-describedby": hasError ? errorId : undefined,
        "aria-disabled": disabled || undefined,
        "aria-busy": loading || undefined,
      },
    );
  },
);

export interface PaymentFieldRowOwnProps {
  /** The one label that is seen: "Card details". The frames' own labels are read by screen readers. */
  label: ReactNode;
  /** Runs when the label is pressed. Move the focus into the first field here. */
  onLabelPress?: (() => void) | undefined;
  /** The height of all frames. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look of all frames. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** Two or more `PaymentFieldFrame`, the one for the number first. */
  children: ReactNode;
}

export type PaymentFieldRowProps = PaymentFieldRowOwnProps & Omit<PartProps<"div">, "children">;

/**
 * One line from 28rem on: the first frame takes three parts and the others one. Below that the first
 * has a line of its own. The frames share their borders, and only the outer corners are round.
 */
const joined = [
  "isolate flex flex-wrap [&>*]:min-w-0 [&>*]:flex-[1_1_20%] @md:[&>*]:flex-[1_1_0%]",
  "[&>:first-child]:flex-[3_1_100%] @md:[&>:first-child]:flex-[3_1_0%]",
  "[&>:not(:first-child)]:-mt-px [&>:nth-child(n+3)]:-ms-px",
  "@md:[&>:not(:first-child)]:mt-0 @md:[&>:not(:first-child)]:-ms-px",
  "[&>:first-child]:rounded-ss-md [&>:first-child]:rounded-se-md [&>:only-child]:rounded-es-md",
  "@md:[&>:first-child:not(:only-child)]:rounded-se-none @md:[&>:first-child]:rounded-es-md",
  "[&>:nth-child(2)]:rounded-es-md @md:[&>:nth-child(2)]:rounded-es-none",
  "[&>:last-child]:rounded-ee-md @md:[&>:last-child]:rounded-se-md",
].join(" ");

/** Several frames as one field: number, date and code. Their messages stand below it. */
export const PaymentFieldRow = forwardRef<HTMLDivElement, PaymentFieldRowProps>(
  function PaymentFieldRow({ label, onLabelPress, size, variant, children, ...props }, ref) {
    const labelId = useId();
    const [errors, setErrors] = useState<HTMLElement | null>(null);
    const row = useMemo(() => ({ size, variant, errors }), [size, variant, errors]);
    const element = usePart(
      "div",
      "payment-field-row",
      "@container flex w-full min-w-0 flex-col",
      {
        ...props,
        children: (
          <>
            {/* biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/useKeyWithClickEvents: for a mouse; the keyboard goes to the fields themselves. */}
            <span
              id={labelId}
              data-slot="payment-field-label"
              onMouseDown={(event) => event.preventDefault()}
              onClick={onLabelPress}
              className={cn(labelClasses, "mb-1.5 cursor-default self-start wrap-break-word")}
            >
              {label}
            </span>
            <div data-slot="payment-field-frames" className={joined}>
              {children}
            </div>
            <div ref={setErrors} data-slot="payment-field-messages" aria-live="polite" />
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
      { role: "group", "aria-labelledby": labelId },
    );
    return <RowContext.Provider value={row}>{element}</RowContext.Provider>;
  },
);

/** The page's look in plain values, which a frame of another site understands. */
export interface TokenStyles {
  /** Of the text. All colours are `rgb(…)`, or `rgba(…)` where they can be seen through. */
  color: string;
  placeholderColor: string;
  backgroundColor: string;
  borderColor: string;
  primaryColor: string;
  errorColor: string;
  successColor: string;
  /** A font that your page loads has to be loaded in the provider's frame too. */
  fontFamily: string;
  /** In pixels: `"14px"`, and `"16px"` on phones, where Safari zooms into anything smaller. */
  fontSize: string;
  fontWeight: string;
  lineHeight: string;
  colorScheme: "light" | "dark";
}

const colorClasses = {
  color: "text-foreground",
  placeholderColor: "text-muted-foreground",
  backgroundColor: "text-background",
  borderColor: "text-input",
  primaryColor: "text-primary",
  errorColor: "text-destructive",
  successColor: "text-success",
} as const;

/** `color(srgb 0.1 0.2 0.3 / 0.5)` as `rgba(26, 51, 77, 0.5)`, the form that every provider reads. */
function toRgb(color: string): string {
  const [red, green, blue, alpha = 1] = (/^color\(srgb ([^)]+)\)$/.exec(color)?.[1] ?? "")
    .split(/[\s/]+/)
    .filter(Boolean)
    // "none" is 0.
    .map((part) => Number.parseFloat(part) || 0);
  if (red === undefined || green === undefined || blue === undefined) return color;
  // What sRGB doesn't have is cut to what the screen shows.
  const channels = [red, green, blue].map((x) => Math.round(Math.min(Math.max(x, 0), 1) * 255));
  return alpha < 1
    ? `rgba(${channels.join(", ")}, ${Number(alpha.toFixed(3))})`
    : `rgb(${channels.join(", ")})`;
}

/** Reads the tokens where `place` stands, from elements that are gone before anything is painted. */
function readStyles(place: Element, size: FieldSize): TokenStyles {
  const page = place.ownerDocument;
  const add = (parent: Element, classes: string) => {
    const probe = page.createElement("span");
    probe.className = classes;
    probe.style.transition = "none";
    return parent.appendChild(probe);
  };
  const probe = add(place, `glowyx ${fieldClasses.text[size]}`);
  probe.style.position = "absolute";
  const colors = Object.fromEntries(
    Object.entries(colorClasses).map(([name, classes]) => {
      const token = add(probe, `glowyx ${classes}`);
      // The browser turns any colour into sRGB when it mixes it there, with itself.
      const mixed = add(token, "");
      mixed.style.color = "color-mix(in srgb, currentColor, currentColor)";
      return [name, toRgb(getComputedStyle(mixed).color)];
    }),
  ) as Record<keyof typeof colorClasses, string>;
  const { fontFamily, fontSize, fontWeight, lineHeight, colorScheme } = getComputedStyle(probe);
  probe.remove();
  return {
    ...colors,
    fontFamily,
    fontSize,
    fontWeight,
    lineHeight,
    colorScheme: colorScheme === "dark" ? "dark" : "light",
  };
}

export interface UseTokenStylesOptions {
  /** The size of the frame, which sets the size of the text. Default `"md"`. */
  size?: FieldSize | undefined;
}

/**
 * The current colours and font as plain values for a provider's style options, and new ones when the
 * theme, the mode or the width of the window changes. `null` on the server and until the first look.
 *
 * `ref` names an element whose tokens count, for a page that is dark in one part only. Default: the body.
 */
export function useTokenStyles(
  ref?: RefObject<Element | null>,
  { size = "md" }: UseTokenStylesOptions = {},
): TokenStyles | null {
  const [styles, setStyles] = useState<TokenStyles | null>(null);

  useEffect(() => {
    const place = ref?.current ?? document.body;
    const read = () => {
      const next = readStyles(place, size);
      setStyles((last) => (JSON.stringify(last) === JSON.stringify(next) ? last : next));
    };
    read();

    // A theme is a class or an attribute on an element around the place, out to the page's own.
    const observer = new MutationObserver(read);
    for (let node: Node | null = place; node; ) {
      if (node instanceof Element) observer.observe(node, { attributes: true });
      node = node instanceof ShadowRoot ? node.host : node.parentNode;
    }
    const mode = window.matchMedia?.("(prefers-color-scheme: dark)");
    mode?.addEventListener("change", read);
    window.addEventListener("resize", read);
    window.addEventListener("load", read);
    return () => {
      observer.disconnect();
      mode?.removeEventListener("change", read);
      window.removeEventListener("resize", read);
      window.removeEventListener("load", read);
    };
  }, [ref, size]);

  return styles;
}
