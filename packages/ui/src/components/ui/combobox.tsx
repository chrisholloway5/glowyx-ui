"use client";

import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { cn } from "cn";
import { CheckIcon, ChevronDownIcon, XIcon } from "lucide-react";
import { createContext, forwardRef, useCallback, useContext, useMemo, useState } from "react";
import { FieldVariantContext } from "../../hooks/field-variant-provider.js";
import { useFormReset } from "../../hooks/use-form-reset.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useThemeScope } from "../../hooks/use-theme-scope.js";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import { type FieldVariant, fieldVariants } from "../../lib/field-variants.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { popupClasses } from "../../lib/popup-styles.js";

const frameClasses = [
  "relative flex items-center",
  fieldClasses.box,
  fieldClasses.frameStates,
  "rounded-(--glowyx-combobox-radius,var(--glowyx-fields-corner,var(--glowyx-radius-field,--theme(--radius-md))))",
];

const inputClasses = [
  "h-full min-w-0 flex-1 text-ellipsis border-0 bg-transparent py-1 text-foreground",
  // The browser paints an autofilled input in a colour of its own, right into its corners.
  "rounded-s-[inherit]",
  "outline-none disabled:cursor-(--glowyx-cursor-disabled,not-allowed) forced-colors:disabled:text-[GrayText]",
  fieldClasses.typing,
];

// Button's ghost look: the hover fill and the full-strength focus ring.
const iconButtonClasses = [
  "inline-flex shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-(--glowyx-radius-control,calc(var(--radius)*4)) bg-transparent text-muted-foreground",
  "focus-visible:outline-hidden transition-[color,background-color,box-shadow] duration-150 motion-reduce:transition-none",
  "hover:bg-(--field-hover,--theme(--color-muted)) hover:text-foreground",
  "focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
  // The frame dims them. `disabled:` is for a native disabled fieldset, which sets no data-disabled.
  "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) forced-colors:disabled:text-[GrayText]",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0",
];

// Buttons of 24, 28 and 32px. The last one's margin puts the arrow as far from the frame's end as
// the text is from its start, which is where Select's arrow is.
const iconButtonSizes: Record<FieldSize, string> = {
  sm: "size-6 last:me-[5px] [&_svg]:size-3.5",
  md: "me-1 size-7 last:me-1.5 [&_svg]:size-4",
  lg: "me-1 size-8 last:me-2 [&_svg]:size-4",
};

type RootProps = BaseCombobox.Root.Props<unknown, boolean | undefined>;
type ItemGroup = { items: readonly unknown[] };

const isGroup = (entry: unknown): entry is ItemGroup =>
  Array.isArray((entry as Partial<ItemGroup> | null | undefined)?.items);

/** The text Base UI shows for an item. */
function labelOf(item: unknown, itemToStringLabel: RootProps["itemToStringLabel"]): string {
  if (item == null) return "";
  if (itemToStringLabel) return itemToStringLabel(item);
  if (typeof item !== "object") return String(item);
  const { label, value } = item as { label?: unknown; value?: unknown };
  return String(label ?? value);
}

/**
 * Puts the item whose whole label is `name` first. Enter takes the first match, and "Kansas" would
 * give "Arkansas" if that came earlier.
 */
function putNamedFirst(
  items: readonly unknown[],
  name: string,
  { itemToStringLabel, locale }: Pick<RootProps, "itemToStringLabel" | "locale">,
): readonly unknown[] {
  const groups = isGroup(items[0]) ? (items as readonly ItemGroup[]) : [{ items }];
  const labels = groups.map((group) => group.items.map((item) => labelOf(item, itemToStringLabel)));
  const { compare } = new Intl.Collator(locale, { usage: "search", sensitivity: "base" });
  for (const isNamed of [
    (label: string) => label === name,
    // The filter ignores case and accents too.
    (label: string) => compare(label.trim(), name) === 0,
  ]) {
    const at = labels.findIndex((group) => group.some(isNamed));
    const group = groups[at];
    if (!group) continue;
    const index = labels[at]?.findIndex(isNamed);
    const reordered = [group.items[index as number], ...group.items.filter((_, i) => i !== index)];
    if (group.items === items) return reordered;
    return [{ ...group, items: reordered }, ...groups.filter((other) => other !== group)];
  }
  return items;
}

/** Whether a reset of the form has started the Combobox again. */
const RestartedContext = createContext(false);

/** What has been typed since the list opened. */
const TypedContext = createContext("");

function ComboboxRoot({
  autoHighlight = true,
  defaultOpen,
  items,
  onInputValueChange,
  onOpenChange,
  onOpenChangeComplete,
  ...props
}: RootProps) {
  const { key, ref } = useFormReset<HTMLInputElement>(undefined, {
    // The second one is a ComboboxTrigger that is drawn as another button, without a frame.
    part: "[data-slot=combobox-frame],[data-slot=searchable-select-trigger]",
  });
  const { itemToStringLabel, locale } = props;
  // What has been typed since the list opened. The value's own text, once chosen, isn't.
  const [typed, setTyped] = useState("");
  const ordered = useMemo(
    () =>
      typed && Array.isArray(items)
        ? putNamedFirst(items, typed, { itemToStringLabel, locale })
        : items,
    [items, typed, itemToStringLabel, locale],
  );
  return (
    <RestartedContext.Provider value={key > 0}>
      <TypedContext.Provider value={typed}>
        <BaseCombobox.Root
          key={key}
          autoHighlight={autoHighlight}
          // Starting again after a reset must not open the list again.
          defaultOpen={key === 0 && defaultOpen}
          {...props}
          items={ordered}
          onInputValueChange={(text, details) => {
            const { inputType } = details.event as InputEvent;
            // Spaces alone don't open the list, so nothing would clear them, and they hide the placeholder.
            if (text !== "" && text.trim() === "" && inputType?.startsWith("insert")) {
              details.cancel();
              return;
            }
            onInputValueChange?.(text, details);
            if (details.reason === "input-change" && !details.isCanceled) setTyped(text.trim());
          }}
          onOpenChange={(open, details) => {
            onOpenChange?.(open, details);
            if (open && details.reason !== "input-change") setTyped("");
          }}
          onOpenChangeComplete={(open) => {
            onOpenChangeComplete?.(open);
            // Not before: the options would change places while the list fades out.
            if (!open) setTyped("");
          }}
        />
      </TypedContext.Provider>
      {/* Knows the form. Base UI's own input would turn into a text field if it were given this ref,
          and a second text field stops Enter from submitting a form that has no submit button. */}
      <input ref={ref} type="hidden" form={props.form} />
    </RestartedContext.Provider>
  );
}

/**
 * Holds the value and the open state. Pass `items` to filter them as the user types. The first match
 * is highlighted, so Enter takes it: `autoHighlight={false}` stops that. An item whose whole label was
 * typed comes first. When its form resets, it goes back to `defaultValue`.
 */
// The cast keeps Base UI's type parameters, which a component of our own would lose.
export const Combobox = ComboboxRoot as typeof BaseCombobox.Root;
/** `Multiple` is `true` for several values. `Item` is for items that are not the values themselves. */
export type ComboboxProps<
  Value = unknown,
  Multiple extends boolean | undefined = false,
  Item = Value,
> = BaseCombobox.Root.Props<Value, Multiple, Item>;

/** `disabled`, `readOnly` and `required` go on Combobox, so that its buttons know of them too. */
export interface ComboboxInputProps
  extends Omit<BaseCombobox.Input.Props, "size" | "disabled" | "readOnly" | "required"> {
  /** The height, as Button's: `sm` is 32px, `md` 40px and `lg` 44px. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** Shows a button that clears the choice, or all of them with `multiple`. Default `false`. */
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
      size = "md",
      variant,
      className,
      showClear = false,
      clearLabel = "Clear selection",
      triggerLabel = "Show options",
      autoFocus,
      ...props
    },
    ref,
  ) {
    const inherited = useContext(FieldVariantContext);
    const restarted = useContext(RestartedContext);
    return (
      <BaseCombobox.InputGroup
        data-slot="combobox-frame"
        className={mergeClassName(
          [...frameClasses, fieldClasses.height[size], fieldVariants[variant ?? inherited]],
          className,
        )}
      >
        <BaseCombobox.Input
          ref={ref}
          data-slot="combobox-input"
          className={cn(inputClasses, fieldClasses.padding[size], "pe-1", fieldClasses.text[size])}
          // Starting again after a reset must not take the focus from where it is.
          autoFocus={autoFocus && !restarted}
          {...props}
        />
        {showClear ? (
          <BaseCombobox.Clear
            data-slot="combobox-clear"
            aria-label={clearLabel}
            // It keeps its place when it can't be used, so the frame's text doesn't shift.
            className={cn(
              iconButtonClasses,
              iconButtonSizes[size],
              "[[data-readonly]>&]:invisible",
            )}
          >
            <XIcon aria-hidden="true" />
          </BaseCombobox.Clear>
        ) : null}
        <BaseCombobox.Trigger
          data-slot="combobox-trigger"
          aria-label={triggerLabel}
          // Base UI points it at the field's label, which would win over the name above.
          aria-labelledby={undefined}
          className={cn(iconButtonClasses, iconButtonSizes[size])}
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

/** The popup that holds the list, as wide as the field. Put ComboboxEmpty and ComboboxList in it. */
export const ComboboxContent = forwardRef<HTMLDivElement, ComboboxContentProps>(
  function ComboboxContent(
    {
      className,
      side,
      // The field keeps the focus while the list is open: 4 would touch its ring.
      sideOffset = 6,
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
      <BaseCombobox.Portal container={container} className={useThemeScope()}>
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
                "flex w-(--combobox-width,var(--anchor-width)) flex-col",
                // This height cuts a row through its text, which says that the list goes on.
                "max-h-[min(var(--available-height),var(--combobox-max-height,var(--glowyx-combobox-list-height,19.5rem)))]",
                // With a ComboboxSearch in it, which measures the whole list and sets the width. Only
                // the variables change, so that a size in className still wins.
                "min-h-(--combobox-min-height,auto)",
                "has-[[data-slot=combobox-search]]:[--combobox-max-height:var(--glowyx-combobox-list-height,22.25rem)] has-[[data-slot=combobox-search]]:[--combobox-width:max-content]",
                "data-[side=top]:has-[[data-slot=combobox-search]]:[--combobox-min-height:min(var(--combobox-height,0px),var(--available-height),22.25rem)]",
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

/** The options. With `items` on Combobox, its child is a function that renders each one that matches. */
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

/**
 * An option. `value` is what choosing it gives to `onValueChange`; the chosen one has a tick.
 *
 * A mark of a set size that holds text or an icon, such as a circle with initials, needs `shrink-0`
 * to keep its width beside a label that wraps. Avatar, Badge, Kbd and icons have it already.
 */
export const ComboboxItem = forwardRef<HTMLDivElement, ComboboxItemProps>(function ComboboxItem(
  { className, children, ...props },
  ref,
) {
  const typed = useContext(TypedContext);
  const shared = useMergedRefs(ref);
  // Enter takes an option by its place, and Base UI hears only a moment later that options have
  // changed places: an Enter in between would take the one that was first before. A new ref for each
  // text has React hand the options out again, and then Base UI counts them at once.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new function for each text
  const counted = useCallback(
    (element: HTMLDivElement | null) => shared(element),
    // eslint-disable-next-line -- what it depends on is chosen on purpose
    [shared, typed],
  );
  return (
    <BaseCombobox.Item
      ref={counted}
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

/** What shows when nothing matches the text. Leave it in place always, so that screen readers read it out. */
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

/** Names a group of options. Must sit inside a ComboboxGroup. */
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
