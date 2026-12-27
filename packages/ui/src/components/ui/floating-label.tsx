"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import {
  cloneElement,
  forwardRef,
  type HTMLAttributes,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useContext,
} from "react";
import { FieldVariantContext } from "../../hooks/field-variant-provider.js";
import { fieldClasses } from "../../lib/field-styles.js";
import { type FieldLook, fieldVariants } from "../../lib/field-variants.js";
import { unwrapElement } from "../../lib/unwrap-element.js";
import { Field, FieldDescription, FieldError, type FieldProps } from "./field.js";

export interface FloatingLabelOwnProps {
  /** The label. */
  label: ReactNode;
  /** The label stands in the frame, above the text, or in its top line. Default `"inside"`. */
  variant?: "inside" | "border" | undefined;
  /** 56 or 64px high, with a label of 12 or 13px once it is up. Default `"md"`. */
  size?: "md" | "lg" | undefined;
  /** A border, or a soft fill, which is for `"inside"` only. Default `"outline"`, or what a `FieldVariantProvider` or a `fields-…` class of the page says. */
  fill?: "outline" | "soft" | undefined;
  /** Keeps the label small and up from the start, for a form that comes filled in. Default `false`. */
  labelAlways?: boolean | undefined;
  /** One control: Input, Textarea, NativeSelect, a Select with its trigger, PasswordField or PhoneInput. */
  children?: ReactNode | undefined;
}

export type FloatingLabelProps = FloatingLabelOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof FloatingLabelOwnProps>;

/** The corners of what lies inside the frame's line. */
const cornerClasses =
  "[--floating-corner:calc(var(--glowyx-fields-corner,var(--glowyx-radius-field,calc(var(--radius)*0.875)))-1px)]";

// The label is a row of its own above the control, small, and is only moved and enlarged by a transform
// while the control is empty. So the text has its place from the start, a label of two lines makes the
// frame grow, and nothing can print over anything else, however large the text is.
//
// Empty is what CSS says it is, so all of it is right on a server and without a script. What the browser
// has filled in isn't empty, and neither is a date, for which it draws something itself. With a country or
// a currency before the text, there is no room for a label.
const restClasses = [
  "[&:has(:is(input,textarea):placeholder-shown:not(:focus,:autofill),select:not(:focus)>[data-slot=native-select-placeholder]:checked,[data-slot=select-trigger][data-placeholder]:not(:focus,[data-popup-open])):not(:has([data-slot]~:is(input,textarea)[data-slot]))]:[--floating-rest:1]",
  // On one line it can only be cut off, so it says all once it is up.
  "[&:has(:is(input,textarea):placeholder-shown:not(:focus,:autofill),select:not(:focus)>[data-slot=native-select-placeholder]:checked,[data-slot=select-trigger][data-placeholder]:not(:focus,[data-popup-open])):not(:has([data-slot]~:is(input,textarea)[data-slot]))_[data-slot=floating-label-text]]:truncate",
];

/** `--floating-drop` is the way from the label's place to the middle of the frame. */
const sizeClasses = {
  inside: {
    md: "[--floating-drop:1.25rem] [--floating-shift:0.5rem]",
    lg: "[--floating-drop:1.375rem] [--floating-shift:0.5rem]",
  },
  border: {
    md: "[--floating-drop:2rem] [--floating-shift:0rem]",
    lg: "[--floating-drop:2.25rem] [--floating-shift:0rem]",
  },
};
/** The label at rest is as large as the control's text, which is 16px on a phone. */
const scaleClasses = {
  md: "[--floating-scale:1.3333] sm:[--floating-scale:1.1667] pointer-coarse:[--floating-scale:1.3333]",
  lg: "[--floating-scale:1.2308]",
};

const frameClasses = {
  inside: [
    fieldClasses.box,
    fieldClasses.frameStates,
    "in-data-invalid:border-destructive in-data-invalid:ring-(length:--glowyx-ring-width,3px) in-data-invalid:ring-destructive/25 in-data-invalid:focus-within:ring-destructive",
    "has-[[readonly]]:[--field-bg:var(--muted)]",
    // The browser colours only the input when it fills it in. The frame takes a colour of its own then.
    "has-autofill:[--field-bg:color-mix(in_oklab,var(--primary)_12%,var(--background))]",
  ],
  border: [
    "w-full min-w-0 rounded-(--glowyx-radius-field,--theme(--radius-md)) text-foreground",
    "[--field-bg:transparent] [--floating-line:var(--input)] focus-within:[--floating-line:var(--ring)]",
    "has-aria-invalid:[--floating-line:var(--destructive)]! in-data-invalid:[--floating-line:var(--destructive)]!",
    "has-[[readonly]]:[--field-bg:var(--muted)] has-autofill:[--field-bg:color-mix(in_oklab,var(--primary)_12%,transparent)]",
  ],
};
const disabledClasses =
  "has-[:is(input,select,textarea):disabled,[data-slot=select-trigger][data-disabled]]:cursor-(--glowyx-cursor-disabled,not-allowed) has-[:is(input,select,textarea):disabled,[data-slot=select-trigger][data-disabled]]:opacity-50 forced-colors:has-[:is(input,select,textarea):disabled,[data-slot=select-trigger][data-disabled]]:text-[GrayText] forced-colors:has-[:is(input,select,textarea):disabled,[data-slot=select-trigger][data-disabled]]:opacity-100";

// The frame draws the box and its states, so the control in it gives up its own.
const controlClasses = [
  "[&>[data-slot]]:rounded-none! [&>[data-slot]]:border-0! [&>[data-slot]]:bg-transparent! [&>[data-slot]]:opacity-100! [&>[data-slot]]:shadow-none! [&>[data-slot]]:outline-none! [&>[data-slot]]:ring-0!",
  "[&>[data-slot]]:pt-0! [&>[data-slot]:not(textarea)]:h-auto!",
  // The browser's own colour stays behind the letters only.
  "[&_input]:autofill:bg-clip-text [&_input]:autofill:[-webkit-text-fill-color:var(--foreground)]",
  "[&_[data-slot]>input[data-slot]]:h-6! [&_[data-slot=input-group-addon]]:-my-1 [&_[data-slot=input-group-addon]]:min-h-6!",
  // Light from below while it has the focus, on the row or on the control's own frame. Forced colours
  // have no such light and draw a line.
  "after:pointer-events-none after:absolute after:inset-0 after:-z-1 after:rounded-b-(--floating-corner) after:border-[Highlight] after:bg-linear-to-t after:to-transparent has-[>:is(input,textarea,button):focus]:after:from-primary/8 has-[>:is(input,textarea,button):focus]:after:content-[''] forced-colors:has-[>:is(input,textarea,button):focus]:after:border-b-2",
  "[&>div]:after:pointer-events-none [&>div]:after:absolute [&>div]:after:inset-0 [&>div]:after:-z-1 [&>div]:after:rounded-b-(--floating-corner) [&>div]:after:border-[Highlight] [&>div]:after:bg-linear-to-t [&>div]:after:to-transparent [&>div]:focus-within:after:from-primary/8 [&>div]:focus-within:after:content-[''] forced-colors:[&>div]:focus-within:after:border-b-2",
  // A placeholder shows only when the label has left its place.
  "[&_:is(input,textarea)]:placeholder:opacity-[calc(1-var(--floating-rest,0))] [&_:is([data-slot=select-value],[data-slot=native-select-control])]:opacity-[calc(1-var(--floating-rest,0))]",
  // An arrow or a button at the end stands in the middle of the frame, and not beside the lower line.
  "[&_:is([data-slot=select-icon],[data-align=end])]:-translate-y-(--floating-shift) [&_[data-slot=native-select-icon]]:-translate-y-[calc(50%+var(--floating-shift)+0.25rem)]!",
];
const controlSizes = {
  inside: {
    md: "[&>[data-slot]]:pb-[7px]! [&>[data-slot]:not(textarea)]:min-h-[calc(2rem-1px)]!",
    lg: "[&>[data-slot]]:pb-[9px]! [&>[data-slot]:not(textarea)]:min-h-[calc(2.375rem-1px)]! [&>[data-slot]]:text-base!",
  },
  border: {
    md: "[&>[data-slot]]:pb-2! [&>[data-slot]:not(textarea)]:min-h-10!",
    lg: "[&>[data-slot]]:pb-2! [&>[data-slot]:not(textarea)]:min-h-12! [&>[data-slot]]:text-base!",
  },
};

const labelSize = { md: "text-xs/4", lg: "text-[0.8125rem]/4" };

/** An input knows that it is empty only by its placeholder, so one without gets a space. */
function withPlaceholder(child: ReactNode): ReactNode {
  const control = unwrapElement(child);
  if (!isValidElement(control)) return child;
  const { props } = control as ReactElement<{ placeholder?: string; children?: ReactNode }>;
  // What holds other parts, such as a Select, isn't the input itself.
  if (props.placeholder || props.children !== undefined) return control;
  return cloneElement(control as ReactElement<{ placeholder?: string }>, { placeholder: " " });
}

/**
 * The frame of a floating label, for a Field that you put together yourself: the label and one control
 * in it. `FloatingField` is the whole Field.
 */
export const FloatingLabel = forwardRef<HTMLDivElement, FloatingLabelProps>(function FloatingLabel(
  {
    label,
    variant = "inside",
    size = "md",
    fill: ownFill,
    labelAlways = false,
    className,
    children,
    ...props
  },
  ref,
) {
  const inherited = useContext(FieldVariantContext);
  const inside = variant === "inside";
  // A label in the line needs one all around. In the frame it takes what the page has for its fields.
  const look: FieldLook = inside
    ? (ownFill ?? (inherited === "plain" ? "outline" : inherited))
    : "outline";
  return (
    <div
      ref={ref}
      data-slot="floating-label"
      data-variant={variant}
      data-size={size}
      className={cn(
        "group/floating relative isolate flex flex-col",
        frameClasses[variant],
        cornerClasses,
        fieldVariants[look],
        disabledClasses,
        sizeClasses[variant][size],
        scaleClasses[size],
        labelAlways || restClasses,
        className,
      )}
      {...props}
    >
      {inside || (
        // The browser itself leaves a gap for a legend, so whatever is behind the frame shows in it.
        <fieldset
          aria-hidden="true"
          data-slot="floating-label-line"
          className="pointer-events-none absolute inset-0 -z-1 m-0 min-w-0 rounded-[inherit] border border-(--floating-line) bg-(--field-bg) px-[calc(var(--glowyx-pad-field-md,--spacing(3))-5px)] py-0 transition-[border-color] duration-150 group-focus-within/floating:border-2 group-focus-within/floating:px-[calc(var(--glowyx-pad-field-md,--spacing(3))-6px)] motion-reduce:transition-none forced-colors:group-focus-within/floating:border-[Highlight] forced-colors:group-has-aria-invalid/floating:border-dashed forced-colors:group-has-[input:disabled]/floating:border-[GrayText]"
        >
          <legend
            data-slot="floating-label-gap"
            data-label={typeof label === "string" ? label : undefined}
            className={cn(
              "invisible m-0 max-h-[calc(1rem+(1-var(--floating-rest,0))*100rem)] max-w-[calc((1-var(--floating-rest,0))*100%)] overflow-hidden wrap-break-word p-0 font-medium",
              // The words once more, but not as text that a search or a test would find twice.
              typeof label === "string" &&
                "before:mx-1 before:block before:content-[attr(data-label)]",
              labelSize[size],
            )}
          >
            {typeof label === "string" ? null : (
              <span data-slot="floating-label-copy" className="mx-1 block">
                {label}
              </span>
            )}
          </legend>
        </fieldset>
      )}
      {/* biome-ignore lint/a11y/noLabelWithoutControl: Base UI's Field.Label finds its control through the enclosing Field */}
      <BaseField.Label
        data-slot="floating-label-name"
        className={cn(
          "relative block min-w-0 cursor-[inherit] select-none font-medium",
          // Between the text and what is muted: a label at rest is no placeholder, and no answer either.
          "text-[color-mix(in_oklab,var(--foreground)_70%,var(--muted-foreground))]",
          "group-focus-within/floating:text-primary data-invalid:text-destructive forced-colors:data-invalid:text-[CanvasText]",
          "forced-colors:data-disabled:text-[GrayText]",
          // As the text below it.
          "px-(--glowyx-fields-pad,var(--glowyx-pad-field-md,--spacing(3)))",
          inside && { md: "pt-[7px]", lg: "pt-[9px]" }[size],
          labelSize[size],
        )}
      >
        <span
          data-slot="floating-label-text"
          className={cn(
            // A press on the enlarged label is one on the control beneath it.
            "pointer-events-none block w-fit max-w-[calc(100%-var(--floating-rest,0)*(100%-(100%-2rem)/var(--floating-scale)))] wrap-break-word",
            "origin-[0_0] rtl:origin-[100%_0]",
            "[transform:translateY(calc(var(--floating-rest,0)*(var(--floating-drop)-0.5rem*var(--floating-scale))))_scale(calc(1+var(--floating-rest,0)*(var(--floating-scale)-1)))]",
            "transition-transform duration-[120ms] ease-out motion-reduce:transition-none",
          )}
        >
          {label}
        </span>
      </BaseField.Label>
      <div
        data-slot="floating-label-control"
        className={cn("relative min-w-0", controlClasses, controlSizes[variant][size])}
      >
        {withPlaceholder(children)}
      </div>
    </div>
  );
});

export interface FloatingFieldOwnProps extends FloatingLabelOwnProps {
  /** A hint under the frame, read after the label. */
  description?: ReactNode | undefined;
  /**
   * What is wrong, such as an answer of your server. It marks the field as wrong. Without it, the
   * message of the browser, of `validate` or of the Form's `errors` shows when there is one.
   */
  error?: ReactNode | undefined;
}

export type FloatingFieldProps = Omit<FieldProps, keyof FloatingFieldOwnProps> &
  FloatingFieldOwnProps;

/**
 * A Field whose label stands in the frame of its control and moves up when there is something in it.
 * `name`, `invalid`, `disabled`, `validate` and all else a Field takes go to it.
 */
export const FloatingField = forwardRef<HTMLDivElement, FloatingFieldProps>(function FloatingField(
  { label, variant, size, fill, labelAlways, description, error, invalid, children, ...props },
  ref,
) {
  const wrong = error !== undefined && error !== null && error !== false && error !== "";
  return (
    <Field
      ref={ref}
      data-slot="floating-field"
      invalid={invalid ?? (wrong || undefined)}
      {...props}
    >
      <FloatingLabel
        label={label}
        variant={variant}
        size={size}
        fill={fill}
        labelAlways={labelAlways}
      >
        {children}
      </FloatingLabel>
      {description !== undefined && <FieldDescription>{description}</FieldDescription>}
      {wrong ? <FieldError match>{error}</FieldError> : <FieldError />}
    </Field>
  );
});
