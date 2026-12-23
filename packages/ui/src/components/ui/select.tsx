"use client";

import { Select as BaseSelect } from "@base-ui/react/select";
import { cn } from "cn";
import { CheckIcon, ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import { forwardRef } from "react";
import { labelClasses } from "../../lib/label-classes.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { popupClasses } from "../../lib/popup-styles.js";

const triggerClasses = [
  "flex h-10 w-full min-w-0 items-center justify-between gap-2 rounded-md border border-input bg-background px-3 py-1 text-foreground shadow-xs",
  // 16px on small screens stops iOS zooming into the field on focus.
  "text-base sm:text-sm",
  "cursor-default select-none whitespace-nowrap focus-visible:outline-hidden",
  "transition-[color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
  "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring",
  "aria-invalid:border-destructive aria-invalid:ring-[3px] aria-invalid:ring-destructive/25",
  "data-invalid:border-destructive data-invalid:ring-[3px] data-invalid:ring-destructive/25",
  // Focused while invalid: the ring turns full-strength red, so focus still shows.
  "aria-invalid:focus-visible:ring-destructive data-invalid:focus-visible:ring-destructive",
  "disabled:cursor-not-allowed disabled:opacity-50 data-disabled:cursor-not-allowed data-disabled:opacity-50",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0",
];

// Kept mounted so the part is always there to style; hidden until the list can scroll that way.
// Base UI positions the arrows absolutely. The popup is `relative`, so inset-x-0 and top-0 or
// bottom-0 hold them inside its border, and they take its corner radius at their outer edge.
const scrollArrowClasses =
  "inset-x-0 z-1 flex h-6 cursor-default items-center justify-center bg-popover text-muted-foreground not-data-visible:hidden [&_svg]:size-4";

/** Holds the value and the open state. Pass `items` so the trigger can show the chosen option's label. */
export const Select = BaseSelect.Root;
export type SelectProps<
  Value = unknown,
  Multiple extends boolean | undefined = false,
> = BaseSelect.Root.Props<Value, Multiple>;

export type SelectFieldLabelProps = BaseSelect.Label.Props;

/**
 * Names the field: the trigger is read with this text. The label of a group of options is
 * SelectGroupLabel, which shadcn/ui calls SelectLabel.
 */
export const SelectFieldLabel = forwardRef<HTMLDivElement, SelectFieldLabelProps>(
  function SelectFieldLabel({ className, ...props }, ref) {
    return (
      // biome-ignore lint/a11y/noLabelWithoutControl: Base UI's Select.Label names the trigger through the Select root's context
      <BaseSelect.Label
        ref={ref}
        data-slot="select-field-label"
        className={mergeClassName(labelClasses, className)}
        {...props}
      />
    );
  },
);

export type SelectTriggerProps = BaseSelect.Trigger.Props;

export const SelectTrigger = forwardRef<HTMLButtonElement, SelectTriggerProps>(
  function SelectTrigger({ className, children, ...props }, ref) {
    return (
      <BaseSelect.Trigger
        ref={ref}
        data-slot="select-trigger"
        className={mergeClassName(triggerClasses, className)}
        {...props}
      >
        {children}
        <BaseSelect.Icon data-slot="select-icon" className="text-muted-foreground [&>svg]:size-4">
          <ChevronDownIcon aria-hidden="true" />
        </BaseSelect.Icon>
      </BaseSelect.Trigger>
    );
  },
);

export type SelectValueProps = BaseSelect.Value.Props;

export const SelectValue = forwardRef<HTMLSpanElement, SelectValueProps>(function SelectValue(
  { className, ...props },
  ref,
) {
  return (
    <BaseSelect.Value
      ref={ref}
      data-slot="select-value"
      className={mergeClassName("truncate data-placeholder:text-muted-foreground", className)}
      {...props}
    />
  );
});

export interface SelectContentProps
  extends BaseSelect.Popup.Props,
    Pick<
      BaseSelect.Positioner.Props,
      | "side"
      | "sideOffset"
      | "align"
      | "alignOffset"
      | "alignItemWithTrigger"
      | "collisionPadding"
      | "anchor"
    >,
    Pick<BaseSelect.Portal.Props, "container"> {}

export const SelectContent = forwardRef<HTMLDivElement, SelectContentProps>(function SelectContent(
  {
    className,
    children,
    side,
    sideOffset = 4,
    align,
    alignOffset,
    alignItemWithTrigger,
    collisionPadding,
    anchor,
    container,
    ...props
  },
  ref,
) {
  return (
    <BaseSelect.Portal container={container}>
      <BaseSelect.Positioner
        data-slot="select-positioner"
        className={popupClasses.positioner}
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        alignItemWithTrigger={alignItemWithTrigger}
        collisionPadding={collisionPadding}
        anchor={anchor}
      >
        <BaseSelect.Popup
          ref={ref}
          data-slot="select-content"
          className={mergeClassName(
            cn(
              popupClasses.surface,
              "relative flex max-h-(--available-height) min-w-(--anchor-width) flex-col data-[side=none]:max-h-none",
            ),
            className,
          )}
          {...props}
        >
          <BaseSelect.ScrollUpArrow
            keepMounted
            data-slot="select-scroll-up-arrow"
            className={cn(scrollArrowClasses, "top-0 rounded-t-[inherit]")}
          >
            <ChevronUpIcon aria-hidden="true" />
          </BaseSelect.ScrollUpArrow>
          <BaseSelect.List
            data-slot="select-list"
            className="relative min-h-0 flex-1 scroll-py-6 overflow-y-auto"
          >
            {children}
          </BaseSelect.List>
          <BaseSelect.ScrollDownArrow
            keepMounted
            data-slot="select-scroll-down-arrow"
            className={cn(scrollArrowClasses, "bottom-0 rounded-b-[inherit]")}
          >
            <ChevronDownIcon aria-hidden="true" />
          </BaseSelect.ScrollDownArrow>
        </BaseSelect.Popup>
      </BaseSelect.Positioner>
    </BaseSelect.Portal>
  );
});

export type SelectItemProps = BaseSelect.Item.Props;

export const SelectItem = forwardRef<HTMLDivElement, SelectItemProps>(function SelectItem(
  { className, children, ...props },
  ref,
) {
  return (
    <BaseSelect.Item
      ref={ref}
      data-slot="select-item"
      className={mergeClassName(popupClasses.item, className)}
      {...props}
    >
      <BaseSelect.ItemText data-slot="select-item-text">{children}</BaseSelect.ItemText>
      <BaseSelect.ItemIndicator
        data-slot="select-item-indicator"
        className={popupClasses.itemIndicator}
      >
        <CheckIcon aria-hidden="true" />
      </BaseSelect.ItemIndicator>
    </BaseSelect.Item>
  );
});

export type SelectGroupProps = BaseSelect.Group.Props;

export const SelectGroup = forwardRef<HTMLDivElement, SelectGroupProps>(
  function SelectGroup(props, ref) {
    return <BaseSelect.Group ref={ref} data-slot="select-group" {...props} />;
  },
);

export type SelectGroupLabelProps = BaseSelect.GroupLabel.Props;

export const SelectGroupLabel = forwardRef<HTMLDivElement, SelectGroupLabelProps>(
  function SelectGroupLabel({ className, ...props }, ref) {
    return (
      <BaseSelect.GroupLabel
        ref={ref}
        data-slot="select-group-label"
        className={mergeClassName(popupClasses.groupLabel, className)}
        {...props}
      />
    );
  },
);

export type SelectSeparatorProps = BaseSelect.Separator.Props;

export const SelectSeparator = forwardRef<HTMLDivElement, SelectSeparatorProps>(
  function SelectSeparator({ className, ...props }, ref) {
    return (
      <BaseSelect.Separator
        ref={ref}
        data-slot="select-separator"
        className={mergeClassName(popupClasses.separator, className)}
        {...props}
      />
    );
  },
);
