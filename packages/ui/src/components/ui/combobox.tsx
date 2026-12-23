"use client";

import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { cn } from "cn";
import { CheckIcon, ChevronDownIcon, XIcon } from "lucide-react";
import { forwardRef } from "react";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { popupClasses } from "../../lib/popup-styles.js";

const frameClasses = [
  "relative flex h-10 w-full min-w-0 items-center rounded-md border border-input bg-background text-foreground shadow-xs",
  "transition-[color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
  "focus-within:border-ring focus-within:outline-hidden focus-within:ring-[3px] focus-within:ring-ring",
  "has-aria-invalid:border-destructive has-aria-invalid:ring-[3px] has-aria-invalid:ring-destructive/25",
  "data-invalid:border-destructive data-invalid:ring-[3px] data-invalid:ring-destructive/25",
  // Focused while invalid: the ring turns full-strength red, so focus still shows.
  "has-aria-invalid:focus-within:ring-destructive data-invalid:focus-within:ring-destructive",
  "data-disabled:cursor-not-allowed data-disabled:opacity-50",
  // A disabled frame dims its input and buttons with it, so the buttons do not dim themselves again.
  "data-disabled:[&_[data-slot][data-disabled]]:opacity-100",
];

const inputClasses = [
  "h-full min-w-0 flex-1 border-0 bg-transparent py-1 ps-3 pe-1 text-foreground",
  // 16px on small screens stops iOS zooming into the field on focus.
  "text-base sm:text-sm",
  "outline-none placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground",
  "disabled:cursor-not-allowed",
];

// Button's ghost look at size-7: the hover fill and the full-strength focus ring.
const iconButtonClasses = [
  "me-1 inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-[calc(var(--radius)*4)] bg-transparent text-muted-foreground",
  "focus-visible:outline-hidden transition-[color,background-color,box-shadow] duration-150 motion-reduce:transition-none",
  "hover:bg-muted hover:text-foreground",
  "focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
  "data-disabled:cursor-not-allowed data-disabled:opacity-50",
  "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
];

function ComboboxRoot({
  autoHighlight = true,
  ...props
}: BaseCombobox.Root.Props<unknown, boolean | undefined>) {
  return <BaseCombobox.Root autoHighlight={autoHighlight} {...props} />;
}

/**
 * Holds the value and the open state. Pass `items` to filter them as the user types. The first match
 * is highlighted, so Enter takes it: `autoHighlight={false}` stops that.
 */
// The cast keeps Base UI's type parameters, which a component of our own would lose.
export const Combobox = ComboboxRoot as typeof BaseCombobox.Root;
/** `Multiple` is `true` for several values. `Item` is for items that are not the values themselves. */
export type ComboboxProps<
  Value = unknown,
  Multiple extends boolean | undefined = false,
  Item = Value,
> = BaseCombobox.Root.Props<Value, Multiple, Item>;

export interface ComboboxInputProps extends BaseCombobox.Input.Props {
  /** Shows a button that clears the choice. Default `false`. */
  showClear?: boolean | undefined;
  /** Accessible name of the clear button. Default `"Clear selection"`. */
  clearLabel?: string | undefined;
  /** Accessible name of the button that opens the list. Default `"Show options"`. */
  triggerLabel?: string | undefined;
}

/** The text field, with its buttons. `className` styles the frame; every other prop goes to the input. */
export const ComboboxInput = forwardRef<HTMLInputElement, ComboboxInputProps>(
  function ComboboxInput(
    {
      className,
      showClear = false,
      clearLabel = "Clear selection",
      triggerLabel = "Show options",
      ...props
    },
    ref,
  ) {
    return (
      <BaseCombobox.InputGroup
        data-slot="combobox-frame"
        className={mergeClassName(frameClasses, className)}
      >
        <BaseCombobox.Input
          ref={ref}
          data-slot="combobox-input"
          className={inputClasses.join(" ")}
          {...props}
        />
        {showClear ? (
          <BaseCombobox.Clear
            data-slot="combobox-clear"
            aria-label={clearLabel}
            className={cn(iconButtonClasses)}
          >
            <XIcon aria-hidden="true" />
          </BaseCombobox.Clear>
        ) : null}
        <BaseCombobox.Trigger
          data-slot="combobox-trigger"
          aria-label={triggerLabel}
          // Base UI points it at the field's label, which would win over the name above.
          aria-labelledby={undefined}
          className={cn(iconButtonClasses)}
        >
          <ChevronDownIcon aria-hidden="true" />
        </BaseCombobox.Trigger>
      </BaseCombobox.InputGroup>
    );
  },
);

export interface ComboboxContentProps
  extends BaseCombobox.Popup.Props,
    Pick<
      BaseCombobox.Positioner.Props,
      "side" | "sideOffset" | "align" | "alignOffset" | "collisionPadding" | "anchor"
    >,
    Pick<BaseCombobox.Portal.Props, "container"> {}

export const ComboboxContent = forwardRef<HTMLDivElement, ComboboxContentProps>(
  function ComboboxContent(
    {
      className,
      side,
      sideOffset = 4,
      align,
      alignOffset,
      collisionPadding,
      anchor,
      container,
      ...props
    },
    ref,
  ) {
    return (
      <BaseCombobox.Portal container={container}>
        <BaseCombobox.Positioner
          data-slot="combobox-positioner"
          className={popupClasses.positioner}
          side={side}
          sideOffset={sideOffset}
          align={align}
          alignOffset={alignOffset}
          collisionPadding={collisionPadding}
          anchor={anchor}
        >
          <BaseCombobox.Popup
            ref={ref}
            data-slot="combobox-content"
            className={mergeClassName(
              cn(
                popupClasses.surface,
                "flex max-h-[min(var(--available-height),20rem)] w-(--anchor-width) flex-col",
              ),
              className,
            )}
            {...props}
          />
        </BaseCombobox.Positioner>
      </BaseCombobox.Portal>
    );
  },
);

export type ComboboxListProps = BaseCombobox.List.Props;

export const ComboboxList = forwardRef<HTMLDivElement, ComboboxListProps>(function ComboboxList(
  { className, ...props },
  ref,
) {
  return (
    <BaseCombobox.List
      ref={ref}
      data-slot="combobox-list"
      className={mergeClassName(
        "min-h-0 flex-1 overflow-y-auto outline-none data-empty:p-0",
        className,
      )}
      {...props}
    />
  );
});

export type ComboboxItemProps = BaseCombobox.Item.Props;

export const ComboboxItem = forwardRef<HTMLDivElement, ComboboxItemProps>(function ComboboxItem(
  { className, children, ...props },
  ref,
) {
  return (
    <BaseCombobox.Item
      ref={ref}
      data-slot="combobox-item"
      className={mergeClassName(popupClasses.item, className)}
      {...props}
    >
      {children}
      <BaseCombobox.ItemIndicator
        data-slot="combobox-item-indicator"
        className={popupClasses.itemIndicator}
      >
        <CheckIcon aria-hidden="true" />
      </BaseCombobox.ItemIndicator>
    </BaseCombobox.Item>
  );
});

export type ComboboxEmptyProps = BaseCombobox.Empty.Props;

export const ComboboxEmpty = forwardRef<HTMLDivElement, ComboboxEmptyProps>(function ComboboxEmpty(
  { className, ...props },
  ref,
) {
  return (
    <BaseCombobox.Empty
      ref={ref}
      data-slot="combobox-empty"
      className={mergeClassName("px-2 py-1.5 text-muted-foreground text-sm empty:p-0", className)}
      {...props}
    />
  );
});

export type ComboboxGroupProps = BaseCombobox.Group.Props;

export const ComboboxGroup = forwardRef<HTMLDivElement, ComboboxGroupProps>(
  function ComboboxGroup(props, ref) {
    return <BaseCombobox.Group ref={ref} data-slot="combobox-group" {...props} />;
  },
);

export type ComboboxGroupLabelProps = BaseCombobox.GroupLabel.Props;

export const ComboboxGroupLabel = forwardRef<HTMLDivElement, ComboboxGroupLabelProps>(
  function ComboboxGroupLabel({ className, ...props }, ref) {
    return (
      <BaseCombobox.GroupLabel
        ref={ref}
        data-slot="combobox-group-label"
        className={mergeClassName(popupClasses.groupLabel, className)}
        {...props}
      />
    );
  },
);

export type ComboboxSeparatorProps = BaseCombobox.Separator.Props;

export const ComboboxSeparator = forwardRef<HTMLDivElement, ComboboxSeparatorProps>(
  function ComboboxSeparator({ className, ...props }, ref) {
    return (
      <BaseCombobox.Separator
        ref={ref}
        data-slot="combobox-separator"
        className={mergeClassName(popupClasses.separator, className)}
        {...props}
      />
    );
  },
);
