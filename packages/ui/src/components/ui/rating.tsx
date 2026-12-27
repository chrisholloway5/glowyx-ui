"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { cn } from "cn";
import { StarIcon } from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { mergeClassName } from "../../lib/merge-class-name.js";

export interface RatingLook {
  /** How many stars there are, up to ten. Default `5`. */
  max?: number | undefined;
  /** Stars of 20, 24 or 32px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The colour of the full ones. Default `"warning"`, a warm amber. */
  tone?: "warning" | "primary" | "foreground" | undefined;
  /** Another icon in place of the star, such as a heart. It is filled where it counts. */
  icon?: ReactNode | undefined;
  /** What stands where the rating doesn't reach. Default: the outline of `icon`. */
  emptyIcon?: ReactNode | undefined;
}

export interface RatingOwnProps extends RatingLook {
  /** The rating. `0` is none. */
  value?: number | undefined;
  /** The rating at the start, and after a form's reset. Default `0`. */
  defaultValue?: number | undefined;
  /** Runs with the new rating, `0` when it is taken back. */
  onValueChange?: ((value: number, details: BaseRadioGroup.ChangeEventDetails) => void) | undefined;
  /** Whole stars or halves. Default `1`. */
  step?: 1 | 0.5 | undefined;
  /** Lets people take a rating back: they press the same star again, or choose "No rating" with the keys. Default `true`. */
  clearable?: boolean | undefined;
  /** A picture for each step, such as five faces. Only the chosen one lights up, and `max` is their number. */
  icons?: readonly ReactNode[] | undefined;
  /** The name of each step, and of 0. Default "3 stars" and "No rating". */
  labels?: ((value: number) => string) | undefined;
}

const toneClasses = {
  // Amber alone is too light to see on white, so its edge is darker there. In dark mode it glows.
  warning:
    "[--rating-fill:var(--glowyx-rating-fill,var(--warning))] [--rating-on:var(--warning-foreground)] [--rating-line:color-mix(in_oklab,var(--warning-foreground)_calc((1-var(--glow-dark,0))*45%),var(--glowyx-rating-fill,var(--warning)))]",
  primary:
    "[--rating-fill:var(--primary)] [--rating-on:var(--primary-foreground)] [--rating-line:var(--primary)]",
  foreground:
    "[--rating-fill:var(--foreground)] [--rating-on:var(--background)] [--rating-line:var(--foreground)]",
};

const iconSize = { sm: "size-5", md: "size-6", lg: "size-8" };
// 24px at least for a finger, and 4px between two stars.
const itemSize = { sm: "size-6", md: "size-7", lg: "size-9" };

const starLabel = (value: number) =>
  value === 0 ? "No rating" : `${value} ${value === 1 ? "star" : "stars"}`;

/** One icon, full from its start as far as `fill` says, from 0 to 1. */
function Star({
  fill,
  size,
  faded,
  icon = <StarIcon />,
  emptyIcon = icon,
}: {
  fill: number;
  size: "sm" | "md" | "lg";
  faded?: boolean | undefined;
  icon?: ReactNode | undefined;
  emptyIcon?: ReactNode | undefined;
}) {
  const layer = "absolute inset-y-0 start-0 [&_svg]:block [&_svg]:size-full";
  return (
    <span
      aria-hidden="true"
      data-slot="rating-icon"
      className={cn("pointer-events-none relative block shrink-0", iconSize[size])}
    >
      {fill < 1 && (
        <span
          data-slot="rating-empty"
          className={cn(
            layer,
            "text-(--rating-empty,var(--input)) [&_svg]:fill-none",
            iconSize[size],
          )}
        >
          {emptyIcon}
        </span>
      )}
      {fill > 0 && (
        <span
          data-slot="rating-full"
          className={cn(
            layer,
            "overflow-hidden text-(--rating-line) drop-shadow-[0_0_5px_color-mix(in_oklab,var(--rating-fill)_calc(var(--glow-dark,0)*45%),transparent)] [&_svg]:fill-(--rating-fill)",
            "[print-color-adjust:exact] forced-colors:[&_svg]:fill-[CanvasText]",
            faded && "opacity-60",
          )}
          style={{ width: `${fill * 100}%` }}
        >
          <span data-slot="rating-shape" className={cn("block", iconSize[size])}>
            {icon}
          </span>
        </span>
      )}
    </span>
  );
}

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

/** How much of star number `index` a rating fills. */
const fillOf = (rating: number, index: number) => Math.min(Math.max(rating - index, 0), 1);

export type RatingProps = Omit<
  BaseRadioGroup.Props<number>,
  "value" | "defaultValue" | "onValueChange" | "children"
> &
  RatingOwnProps;

/** Asks for a rating with stars. A radio group underneath: name it with a FieldLabel or an `aria-label`. */
export const Rating = forwardRef<HTMLDivElement, RatingProps>(function Rating(
  {
    value,
    defaultValue = 0,
    onValueChange,
    step = 1,
    clearable = true,
    icons,
    max = icons?.length ?? 5,
    size = "md",
    tone = "warning",
    icon,
    emptyIcon,
    labels = starLabel,
    disabled,
    readOnly,
    className,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    onPointerLeave,
    onClickCapture,
    ...props
  },
  forwardedRef,
) {
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(forwardedRef, () => root.current as HTMLDivElement, []);
  const { key, ref } = useFormReset(root);
  const [current, setCurrent] = useResetValue(key, value, defaultValue);
  const reducedMotion = useReducedMotion();
  // What a mouse is over, or a finger that slides.
  const [preview, setPreview] = useState<number | null>(null);
  // A finger on the stars: the star it began on, and when it chose another one by sliding there.
  const finger = useRef({ from: null as HTMLElement | null, chose: Number.NEGATIVE_INFINITY });

  const fixed = disabled || readOnly;
  const shown = fixed ? current : (preview ?? current);
  const steps = icons ? 1 : 1 / step;

  const radios = () =>
    Array.from(root.current?.querySelectorAll<HTMLElement>("[data-slot=rating-radio]") ?? []);
  const none = () => root.current?.querySelector<HTMLElement>("[data-slot=rating-none]");
  const nearest = ({ clientX, clientY }: { clientX: number; clientY: number }) => {
    const distance = (radio: Element) => {
      const { left, right, top, bottom } = radio.getBoundingClientRect();
      return Math.hypot(clientX - (left + right) / 2, clientY - (top + bottom) / 2);
    };
    return radios().reduce((best, radio) => (distance(radio) < distance(best) ? radio : best));
  };

  const drawRadio = (rating: number, place: string) => (
    // In a Field, Base UI gives every radio the Field's own label and id. This one keeps them to
    // the group.
    <BaseField.Root key={rating} render={contentsOnly}>
      <BaseRadio.Root
        value={rating}
        aria-label={labels(rating)}
        data-slot={rating === 0 ? "rating-none" : "rating-radio"}
        data-rating={rating}
        className={cn("focus-visible:outline-hidden", place)}
        // To the group no rating is no answer, so that `required` holds. To a person it is one.
        {...(rating === 0 && { "aria-checked": current === 0 })}
        onPointerEnter={(event) => {
          if (event.pointerType !== "touch" && rating > 0) setPreview(rating);
        }}
        onClick={(event) => {
          // Not for the keys: Space on the chosen star, which has no `detail`, leaves it chosen.
          if (rating === 0 || rating !== current || !clearable || fixed || event.detail === 0)
            return;
          event.preventBaseUIHandler();
          none()?.click();
        }}
      />
    </BaseField.Root>
  );

  return (
    <BaseRadioGroup
      ref={ref}
      data-slot="rating"
      className={mergeClassName(
        cn(
          "relative inline-flex w-fit max-w-full flex-wrap rounded-md",
          icons && "gap-1",
          toneClasses[tone],
          // A finger that slides along the stars is ours, one that scrolls the page is the page's.
          fixed ? "cursor-default" : "cursor-(--glowyx-cursor-action,pointer) touch-pan-y",
          // The stars show which one has the focus, as it is the chosen one.
          "has-focus-visible:outline-hidden has-focus-visible:ring-(length:--glowyx-ring-width,3px) has-focus-visible:ring-ring has-focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] has-focus-visible:ring-offset-background",
          "aria-invalid:[--rating-empty:var(--destructive)] data-invalid:[--rating-empty:var(--destructive)]",
          "forced-colors:aria-invalid:outline-2 forced-colors:aria-invalid:outline-dashed",
          "data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50",
        ),
        className,
      )}
      {...props}
      disabled={disabled}
      readOnly={readOnly}
      value={current === 0 ? null : current}
      onValueChange={(next, details) => {
        const rating = next ?? 0;
        onValueChange?.(rating, details);
        if (details.isCanceled) return;
        setPreview(null);
        setCurrent(rating);
        if (rating === 0 || reducedMotion) return;
        root.current
          ?.querySelectorAll("[data-slot=rating-item]")
          .item(Math.ceil(rating) - 1)
          ?.firstElementChild?.animate?.(
            [{ scale: 1 }, { scale: 1.15, offset: 0.4 }, { scale: 1 }],
            { duration: 250, easing: "ease-out" },
          );
      }}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        const isFinger = event.pointerType === "touch" && !fixed;
        finger.current.from = isFinger ? nearest(event) : null;
      }}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        const { from } = finger.current;
        if (!from) return;
        const radio = nearest(event);
        if (radio !== from || preview !== null) setPreview(Number(radio.dataset.rating));
      }}
      onPointerUp={(event) => {
        onPointerUp?.(event);
        const { from } = finger.current;
        finger.current.from = null;
        if (!from) return;
        setPreview(null);
        const radio = nearest(event);
        if (radio === from) return;
        radio.click();
        finger.current.chose = event.timeStamp;
      }}
      onPointerCancel={(event) => {
        onPointerCancel?.(event);
        finger.current.from = null;
        setPreview(null);
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        if (event.pointerType !== "touch") setPreview(null);
      }}
      onClickCapture={(event) => {
        onClickCapture?.(event);
        // After a short slide the browser still sends a click, to the star it began on.
        if (event.detail > 0 && event.timeStamp - finger.current.chose < 500)
          event.stopPropagation();
      }}
    >
      {clearable && drawRadio(0, "sr-only")}
      {Array.from({ length: max }, (_, index) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: a star is its place
          key={index}
          data-slot="rating-item"
          className={cn("relative flex items-center justify-center", itemSize[size])}
        >
          {icons ? (
            <span
              aria-hidden="true"
              data-slot="rating-icon"
              className={cn(
                "flex size-full items-center justify-center rounded-full transition-colors duration-150 motion-reduce:transition-none [&_svg]:size-5/6",
                current === index + 1
                  ? "bg-(--rating-fill) text-(--rating-on) [print-color-adjust:exact] forced-color-adjust-none forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
                  : "text-(--rating-empty,var(--muted-foreground))",
                shown === index + 1 && shown !== current && "bg-muted text-foreground",
              )}
            >
              {icons[index]}
            </span>
          ) : (
            <Star
              fill={fillOf(shown, index)}
              size={size}
              faded={shown !== current}
              icon={icon}
              emptyIcon={emptyIcon}
            />
          )}
          {Array.from({ length: steps }, (_, part) =>
            drawRadio(
              index + (part + 1) / steps,
              cn(
                "absolute inset-y-0",
                part === 0 ? "start-0" : "end-0",
                steps === 1 ? "w-full" : "w-1/2",
              ),
            ),
          )}
        </span>
      ))}
    </BaseRadioGroup>
  );
});

export interface RatingDisplayOwnProps extends RatingLook {
  /** The average, such as `4.3`. */
  value: number;
  /** How many reviews it comes from. Shown behind the stars. */
  count?: number | undefined;
  /** What the value is rounded to. Default `0.1`. */
  precision?: number | undefined;
  /** Writes the number in front of the stars. Default `false`. */
  showValue?: boolean | undefined;
  /** The language of the numbers. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
}

export type RatingDisplayProps = Omit<PartProps<"span">, "children"> & RatingDisplayOwnProps;

/**
 * Shows an average with stars that are cut exactly where it is. A screen reader reads it as one
 * picture: "4.3 of 5 stars, 128 reviews". For another language, write that as `aria-label`.
 */
export const RatingDisplay = forwardRef<HTMLSpanElement, RatingDisplayProps>(function RatingDisplay(
  {
    value,
    count,
    precision = 0.1,
    showValue = false,
    max = 5,
    size = "md",
    tone = "warning",
    icon,
    emptyIcon,
    locale,
    ...props
  },
  ref,
) {
  const language = useFormatLocale(locale);
  const rating = Math.min(Math.max(Math.round(value / precision) * precision || 0, 0), max);
  const digits = String(precision).split(".")[1]?.length ?? 0;
  const write = (number: number, minimumFractionDigits = 0) =>
    new Intl.NumberFormat(language, {
      minimumFractionDigits,
      maximumFractionDigits: digits,
    }).format(number);
  const reviews =
    count === undefined ? "" : `, ${write(count)} ${count === 1 ? "review" : "reviews"}`;
  return usePart(
    "span",
    "rating-display",
    cn(
      "inline-flex max-w-full flex-wrap items-center gap-x-1.5 align-middle",
      size === "lg" ? "text-base" : "text-sm",
      toneClasses[tone],
    ),
    {
      ...props,
      children: (
        <>
          {showValue && (
            <span
              data-slot="rating-value"
              className="font-medium tabular-nums"
              suppressHydrationWarning
            >
              {write(rating, digits)}
            </span>
          )}
          <span data-slot="rating-stars" className="flex gap-0.5">
            {Array.from({ length: max }, (_, index) => (
              <Star
                // biome-ignore lint/suspicious/noArrayIndexKey: a star is its place
                key={index}
                fill={fillOf(rating, index)}
                size={size}
                icon={icon}
                emptyIcon={emptyIcon}
              />
            ))}
          </span>
          {count !== undefined && (
            <span
              data-slot="rating-count"
              className="text-muted-foreground tabular-nums"
              suppressHydrationWarning
            >
              ({write(count)})
            </span>
          )}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      role: "img",
      "aria-label": `${write(rating)} of ${max} stars${reviews}`,
      suppressHydrationWarning: true,
    },
  );
});
