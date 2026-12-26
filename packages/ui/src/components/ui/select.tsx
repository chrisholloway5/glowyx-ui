"use client";

import { Select as BaseSelect } from "@base-ui/react/select";
import { cn } from "cn";
import { CheckIcon, ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import { createContext, forwardRef, useContext, useEffect, useRef } from "react";
import { FieldVariantContext } from "../../hooks/field-variant-provider.js";
import { useFormReset } from "../../hooks/use-form-reset.js";
import { useThemeScope } from "../../hooks/use-theme-scope.js";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import { type FieldVariant, fieldVariants } from "../../lib/field-variants.js";
import { labelClasses } from "../../lib/label-classes.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { popupClasses } from "../../lib/popup-styles.js";

const triggerClasses = [
  "flex items-center justify-between gap-2 py-1",
  "cursor-(--glowyx-cursor-choice,default) select-none whitespace-nowrap",
  fieldClasses.box,
  "rounded-(--glowyx-select-radius,var(--glowyx-fields-corner,var(--glowyx-radius-field,--theme(--radius-md))))",
  fieldClasses.states,
  "[&_svg]:pointer-events-none [&_svg]:shrink-0",
];

const arrowSize = { sm: "[&>svg]:size-3.5", md: "[&>svg]:size-4", lg: "[&>svg]:size-4" };

// Kept mounted so the part is always there to style; hidden until the list can scroll that way.
// Base UI positions the arrows absolutely. The popup is `relative`, so inset-x-0 and top-0 or
// bottom-0 hold them inside its border, and they take its corner radius at their outer edge.
const scrollArrowClasses =
  "inset-x-0 z-1 flex h-6 cursor-default items-center justify-center bg-popover text-muted-foreground not-data-visible:hidden [&_svg]:size-4";

// An icon before an option's label: beside it, 16px unless it has a size of its own, and with room
// for a long word. An option of plain text stays a plain line of text.
const itemTextClasses =
  "has-[>svg]:flex has-[>svg]:items-center has-[>svg]:gap-2 has-[>svg]:wrap-anywhere [:where(&)>:where(svg)]:size-4 [&>svg]:shrink-0";

/** What `onOpenChange` hears when a reset closes the list. It has closed, so there is nothing to call off. */
function resetDetails(): BaseSelect.Root.OpenChangeEventDetails {
  return {
    reason: "none",
    event: new Event("reset"),
    trigger: undefined,
    isCanceled: false,
    isPropagationAllowed: false,
    cancel() {},
    allowPropagation() {},
    preventUnmountOnClose() {},
  };
}

/** Whether a reset of the form has started the Select again. */
const RestartedContext = createContext(false);

/** `Multiple` is `true` for several values. */
export type SelectProps<
  Value = unknown,
  Multiple extends boolean | undefined = false,
> = BaseSelect.Root.Props<Value, Multiple>;

/**
 * Holds the value and the open state. Pass `items` so the trigger can show the chosen option's label.
 * When its form resets, it goes back to `defaultValue`.
 */
export function Select<Value, Multiple extends boolean | undefined = false>({
  defaultOpen,
  open,
  onOpenChange,
  ...props
}: SelectProps<Value, Multiple>) {
  const { key, ref } = useFormReset<HTMLInputElement>(undefined, {
    part: "[data-slot=select-trigger]",
  });
  /** The key of the root whose list is open. */
  const openIn = useRef(defaultOpen ? 0 : null);

  // An open list goes with the old root when the form resets, so nothing else says that it closed.
  useEffect(() => {
    if (openIn.current === null || openIn.current === key) return;
    openIn.current = null;
    if (open !== false) onOpenChange?.(false, resetDetails());
  }, [key, open, onOpenChange]);

  return (
    <RestartedContext.Provider value={key > 0}>
      <BaseSelect.Root
        key={key}
        // Starting again after a reset must not open the list again.
        defaultOpen={key === 0 && defaultOpen}
        open={open}
        onOpenChange={(next, details) => {
          onOpenChange?.(next, details);
          if (!details.isCanceled) openIn.current = next ? key : null;
        }}
        {...props}
      />
      {/* Knows the form. Base UI's own input would turn into a text field if it were given this ref,
          and a second text field stops Enter from submitting a form that has no submit button.
          With several values that input has no name, so this one says that it is there to hold. */}
      <input
        ref={ref}
        type="hidden"
        form={props.form}
        data-unseen={props.multiple ? "" : undefined}
      />
    </RestartedContext.Provider>
  );
}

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
        className={mergeClassName([labelClasses, "data-disabled:opacity-50"], className)}
        {...props}
      />
    );
  },
);

export interface SelectTriggerProps extends BaseSelect.Trigger.Props {
  /**
   * The height, as Button's: `sm` is 32px, `md` 40px and `lg` 44px. `"default"` is another name
   * for `"md"`, for code written for shadcn/ui. Default `"md"`.
   */
  size?: FieldSize | "default" | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
}

/** The button that shows the value and opens the list. Without a visible label, give it an `aria-label`. */
export const SelectTrigger = forwardRef<HTMLButtonElement, SelectTriggerProps>(
  function SelectTrigger(
    { size: sizeProp = "md", variant, className, children, autoFocus, ...props },
    ref,
  ) {
    const inherited = useContext(FieldVariantContext);
    const restarted = useContext(RestartedContext);
    const size = sizeProp === "default" ? "md" : sizeProp;
    return (
      <BaseSelect.Trigger
        ref={ref}
        data-slot="select-trigger"
        className={mergeClassName(
          [
            ...triggerClasses,
            fieldClasses.height[size],
            fieldClasses.padding[size],
            fieldClasses.text[size],
            fieldVariants[variant ?? inherited],
          ],
          className,
        )}
        // Starting again after a reset must not take the focus from where it is.
        autoFocus={autoFocus && !restarted}
        {...props}
      >
        {children}
        <BaseSelect.Icon
          data-slot="select-icon"
          // A flex box, or without Tailwind's reset the arrow stands on the text's baseline.
          className={cn("flex text-muted-foreground", arrowSize[size])}
        >
          <ChevronDownIcon aria-hidden="true" />
        </BaseSelect.Icon>
      </BaseSelect.Trigger>
    );
  },
);

export type SelectValueProps = BaseSelect.Value.Props;

/** The chosen option's label, or `placeholder` while nothing is chosen. Goes inside SelectTrigger. */
export const SelectValue = forwardRef<HTMLSpanElement, SelectValueProps>(function SelectValue(
  { className, ...props },
  ref,
) {
  return (
    <BaseSelect.Value
      ref={ref}
      data-slot="select-value"
      className={mergeClassName(
        [
          "truncate data-placeholder:text-muted-foreground forced-colors:data-placeholder:text-[GrayText]",
          // After an icon it stays beside it; first in the trigger, its place is the trigger's to say.
          "not-first:me-auto",
        ],
        className,
      )}
      {...props}
    />
  );
});

export interface SelectContentProps
  extends BaseSelect.Popup.Props,
    Pick<
      BaseSelect.Positioner.Props,
      "sideOffset" | "alignOffset" | "alignItemWithTrigger" | "collisionPadding" | "anchor"
    >,
    Pick<BaseSelect.Portal.Props, "container"> {
  /**
   * Which side of the trigger the list opens on. Used when `alignItemWithTrigger` is `false`, or
   * when the list can't line up with the trigger. A list opened by touch always uses it. Default
   * `"bottom"`.
   */
  side?: BaseSelect.Positioner.Props["side"] | undefined;
  /** How the list lines up with the trigger along that side. Default `"start"`. */
  align?: BaseSelect.Positioner.Props["align"] | undefined;
}

/** The list that opens. Opened with a mouse, it lines the chosen option up with the trigger. */
export const SelectContent = forwardRef<HTMLDivElement, SelectContentProps>(function SelectContent(
  {
    className,
    children,
    side,
    sideOffset = 4,
    align = "start",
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
    <BaseSelect.Portal container={container} className={useThemeScope()}>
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
              "relative flex max-h-[min(var(--available-height),var(--glowyx-select-list-height,100dvh))] min-w-(--anchor-width) flex-col data-[side=none]:max-h-none",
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

/**
 * An option of the list, chosen by its `value`.
 *
 * An icon can stand before the label. For another mark, wrap it and the label in a span with
 * `flex items-center gap-2` and give the mark `shrink-0`, so that it keeps its width when the label
 * wraps. Avatar and Badge have it already.
 */
export const SelectItem = forwardRef<HTMLDivElement, SelectItemProps>(function SelectItem(
  { className, children, ...props },
  ref,
) {
  return (
    <BaseSelect.Item
      ref={ref}
      data-slot="select-item"
      className={mergeClassName(
        [popupClasses.item, "[:where(&)]:min-h-(--glowyx-select-item-height,revert-layer)"],
        className,
      )}
      {...props}
    >
      <BaseSelect.ItemText data-slot="select-item-text" className={itemTextClasses}>
        {children}
      </BaseSelect.ItemText>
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

/** Names a group of options. Must sit inside a SelectGroup. The field's own label is SelectFieldLabel. */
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
