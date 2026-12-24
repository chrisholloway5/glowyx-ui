"use client";

import { Input as BaseInput } from "@base-ui/react/input";
import { cn } from "cn";
import { ChevronDownIcon } from "lucide-react";
import { type ComponentPropsWithoutRef, forwardRef, type Ref, useContext, useRef } from "react";
import { FieldVariantContext } from "../../hooks/field-variant-provider.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import { type FieldVariant, fieldVariants } from "../../lib/field-variants.js";

const frameClasses = [
  "relative flex",
  fieldClasses.box,
  fieldClasses.frameStates,
  // The shared states ask for an input, which a select isn't.
  "has-[>select:disabled]:cursor-(--glowyx-cursor-disabled,not-allowed) has-[>select:disabled]:opacity-50 has-[>select:disabled]:[--field-edge:transparent]",
  "forced-colors:has-[>select:disabled]:border-[GrayText] forced-colors:has-[>select:disabled]:text-[GrayText] forced-colors:has-[>select:disabled]:opacity-100",
];

const selectClasses = [
  "w-full min-w-0 appearance-none rounded-[inherit] border-0 bg-transparent text-[length:inherit] text-inherit leading-[inherit] outline-none disabled:cursor-(--glowyx-cursor-disabled,not-allowed)",
  // The browser fades a disabled select by itself, and the frame does it already.
  "disabled:opacity-100",
];

/** The list takes the select's colours, and the muted one is only for the placeholder. */
const singleClasses = [
  "cursor-default truncate",
  "has-[>[data-slot=native-select-placeholder]:checked]:text-muted-foreground forced-colors:has-[>[data-slot=native-select-placeholder]:checked]:text-[GrayText]",
  "[&_:is(option,optgroup)]:bg-popover [&_:is(option,optgroup)]:text-popover-foreground [&_option:disabled]:text-muted-foreground",
];

/** The arrow stands where Select's does, and the text ends 8px before it. */
const paddings: Record<FieldSize, string> = {
  sm: "ps-(--glowyx-fields-pad,var(--glowyx-pad-field-sm,--spacing(2.5))) pe-8",
  md: "ps-(--glowyx-fields-pad,var(--glowyx-pad-field-md,--spacing(3))) pe-9",
  lg: "ps-(--glowyx-fields-pad,var(--glowyx-pad-field-lg,--spacing(4))) pe-10",
};
const arrows: Record<FieldSize, string> = {
  sm: "end-2.5 size-3.5",
  md: "end-3 size-4",
  lg: "end-4 size-4",
};

export interface NativeSelectOwnProps {
  /** The height and the text, as Button's: 32, 40 or 44px high. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** Styles the frame around the select. */
  className?: string | undefined;
}

/** What a change of the value comes with: `reason`, `event` and `cancel()`. */
type ChangeDetails = BaseInput.ChangeEventDetails;

export interface NativeSelectSingleProps {
  multiple?: false | undefined;
  /** Shown while nothing is chosen. It can't be chosen itself and is no answer for `required`. */
  placeholder?: string | undefined;
  rows?: never | undefined;
  /** The chosen value, when you keep it yourself. `null` or `""` shows the placeholder. */
  value?: string | null | undefined;
  /** What it starts with, and goes back to when its form resets. */
  defaultValue?: string | null | undefined;
  /** Runs when somebody chooses, with the value. */
  onValueChange?: ((value: string, details: ChangeDetails) => void) | undefined;
}

export interface NativeSelectMultipleProps {
  /** Draws a list in which several options can be chosen. */
  multiple: true;
  /** How many lines the list shows before it scrolls. Default `4`. */
  rows?: number | undefined;
  placeholder?: never | undefined;
  value?: readonly string[] | undefined;
  defaultValue?: readonly string[] | undefined;
  onValueChange?: ((value: string[], details: ChangeDetails) => void) | undefined;
}

/** A select's own attributes, `className` for the frame, and `onValueChange`. */
export type NativeSelectProps = Omit<
  ComponentPropsWithoutRef<"select">,
  "size" | "multiple" | "value" | "defaultValue" | "className"
> &
  NativeSelectOwnProps &
  (NativeSelectSingleProps | NativeSelectMultipleProps);

/**
 * The browser's own select in the look of Select. Its options are NativeSelectOption, or plain
 * `<option>`. `ref` is the select element.
 */
export const NativeSelect = forwardRef<HTMLSelectElement, NativeSelectProps>(function NativeSelect(
  {
    size = "md",
    variant: variantProp,
    className,
    placeholder,
    multiple = false,
    rows = 4,
    value: valueProp,
    defaultValue: defaultProp,
    onValueChange,
    children,
    ...props
  },
  forwardedRef,
) {
  const inherited = useContext(FieldVariantContext);
  const variant = variantProp ?? inherited;
  const select = useRef<HTMLSelectElement>(null);
  const ref = useMergedRefs(select, forwardedRef);

  // `undefined` is "not controlled", so an empty value is null. The element knows only "".
  const value = valueProp === null ? "" : valueProp;
  // Without a word about the default, the browser would choose the first option after the placeholder.
  const defaultValue = defaultProp ?? (placeholder === undefined || multiple ? undefined : "");

  // A reset goes back to the options with the attribute `selected`, which React doesn't write for a
  // controlled select. Without it, the first option would show while the owner still has another.
  useIsomorphicLayoutEffect(() => {
    if (value === undefined || !select.current) return;
    for (const option of select.current.options) option.defaultSelected = option.selected;
  });

  const control = {
    multiple,
    size: multiple ? rows : undefined,
    ...(value === undefined ? { defaultValue } : { value }),
    children: (
      <>
        {placeholder !== undefined && !multiple && (
          <option data-slot="native-select-placeholder" value="" disabled hidden>
            {placeholder}
          </option>
        )}
        {children}
      </>
    ),
    ...props,
  };

  return (
    <div
      data-slot="native-select"
      data-size={size}
      data-variant={variant}
      className={cn(
        frameClasses,
        // On the frame, or the list would show a slice of the next line in it.
        multiple ? "py-1.5" : fieldClasses.height[size],
        fieldClasses.text[size],
        fieldVariants[variant],
        className,
      )}
    >
      <BaseInput
        // Base UI types the ref and the props for an input; the element rendered here is a select.
        ref={ref as unknown as Ref<HTMLInputElement>}
        data-slot="native-select-control"
        render={<select />}
        className={cn(
          selectClasses,
          multiple
            ? ["overflow-y-auto", fieldClasses.padding[size]]
            : [singleClasses, paddings[size]],
        )}
        onValueChange={(first, details) => {
          const chosen = multiple
            ? Array.from(select.current?.selectedOptions ?? [], (option) => option.value)
            : first;
          (
            onValueChange as
              | ((value: string | string[], details: ChangeDetails) => void)
              | undefined
          )?.(chosen, details);
        }}
        {...(control as unknown as BaseInput.Props)}
      />
      {!multiple && (
        <ChevronDownIcon
          aria-hidden="true"
          data-slot="native-select-icon"
          className={cn(
            "pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted-foreground forced-colors:text-inherit",
            arrows[size],
          )}
        />
      )}
    </div>
  );
});

export type NativeSelectOptionProps = ComponentPropsWithoutRef<"option">;

/** An option. It holds text only: for icons or a description, take Select. */
export const NativeSelectOption = forwardRef<HTMLOptionElement, NativeSelectOptionProps>(
  function NativeSelectOption(props, ref) {
    return <option ref={ref} data-slot="native-select-option" {...props} />;
  },
);

export interface NativeSelectGroupProps extends ComponentPropsWithoutRef<"optgroup"> {
  /** The name above its options. */
  label: string;
}

/** Options that belong together. */
export const NativeSelectGroup = forwardRef<HTMLOptGroupElement, NativeSelectGroupProps>(
  function NativeSelectGroup(props, ref) {
    return <optgroup ref={ref} data-slot="native-select-group" {...props} />;
  },
);
