"use client";

import { Menu as BaseMenu } from "@base-ui/react/menu";
import { cn } from "cn";
import { CheckIcon, ChevronRightIcon, CircleIcon } from "lucide-react";
import { forwardRef, type ReactElement, type RefAttributes } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useThemeScope } from "../../hooks/use-theme-scope.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { menuContentClasses, popupClasses } from "../../lib/popup-styles.js";
import { withoutScript } from "../../lib/script-address.js";

/** Holds the open state of a menu and the button that opens it. */
export const Menu = BaseMenu.Root;
export type MenuProps = BaseMenu.Root.Props;

export type MenuTriggerProps = BaseMenu.Trigger.Props;

/** Carries no classes of its own: style it with `render={<Button … />}`. */
export const MenuTrigger = forwardRef<HTMLButtonElement, MenuTriggerProps>(
  function MenuTrigger(props, ref) {
    return <BaseMenu.Trigger ref={ref} data-slot="menu-trigger" {...props} />;
  },
);

export interface MenuContentProps
  extends BaseMenu.Popup.Props,
    Pick<
      BaseMenu.Positioner.Props,
      "side" | "sideOffset" | "align" | "alignOffset" | "collisionPadding" | "anchor"
    >,
    Pick<BaseMenu.Portal.Props, "container"> {}

/** The menu that opens, with the items inside. Placement props such as `side` and `align` go here. */
export const MenuContent = forwardRef<HTMLDivElement, MenuContentProps>(function MenuContent(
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
    <BaseMenu.Portal container={container} className={useThemeScope()}>
      <BaseMenu.Positioner
        data-slot="menu-positioner"
        className={popupClasses.positioner}
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        collisionPadding={collisionPadding}
        anchor={anchor}
      >
        <BaseMenu.Popup
          ref={ref}
          data-slot="menu-content"
          className={mergeClassName(menuContentClasses, className)}
          {...props}
        />
      </BaseMenu.Positioner>
    </BaseMenu.Portal>
  );
});

/** What an action item, a link item and a submenu trigger share. */
/** What the variables of a menu change in a row. */
const rowClasses = cn(
  popupClasses.item,
  "rounded-(--glowyx-menu-item-radius,var(--glowyx-radius-item,max(0px,var(--glowyx-radius-popup,--theme(--radius-sm)_+_var(--glowyx-pad-popup,--spacing(1)))_-_var(--glowyx-pad-popup,--spacing(1))))) ps-(--glowyx-menu-item-pad,--spacing(2)) [:where(&)]:min-h-(--glowyx-menu-item-height,revert-layer)",
);

const itemClasses = cn(
  rowClasses,
  "pe-(--glowyx-menu-item-pad,--spacing(2)) [&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0",
);

export interface MenuItemProps extends BaseMenu.Item.Props {
  /**
   * How the item looks: `destructive` is red, for an action that removes something.
   * @default "default"
   */
  variant?: "default" | "destructive" | undefined;
}

/**
 * An action: pass `onClick`. For another page use MenuLinkItem.
 *
 * A mark of a set size that holds text or an icon, such as a circle with initials, needs `shrink-0`
 * to keep its width beside a label that wraps. Avatar, Badge, Kbd and icons have it already.
 */
export const MenuItem = forwardRef<HTMLDivElement, MenuItemProps>(function MenuItem(
  { className, variant = "default", ...props },
  ref,
) {
  return (
    <BaseMenu.Item
      ref={ref}
      data-slot="menu-item"
      data-variant={variant}
      className={mergeClassName(
        cn(itemClasses, variant === "destructive" && "text-destructive"),
        className,
      )}
      {...props}
    />
  );
});

export interface MenuLinkItemProps extends BaseMenu.LinkItem.Props {
  /**
   * Whether choosing the item closes the menu.
   * @default true
   */
  closeOnClick?: boolean | undefined;
}

/** An item that goes to another page. */
export const MenuLinkItem = forwardRef<HTMLAnchorElement, MenuLinkItemProps>(function MenuLinkItem(
  // Base UI leaves the menu open, over the new page of an app that changes pages by itself.
  { className, closeOnClick = true, ...props },
  ref,
) {
  return (
    <BaseMenu.LinkItem
      ref={ref}
      data-slot="menu-link-item"
      closeOnClick={closeOnClick}
      className={mergeClassName(itemClasses, className)}
      {...withoutScript(props, "menuitem")}
    />
  );
});

export type MenuCheckboxItemProps = BaseMenu.CheckboxItem.Props;

/** An item that turns something on or off. The menu stays open, unless you pass `closeOnClick`. */
export const MenuCheckboxItem = forwardRef<HTMLDivElement, MenuCheckboxItemProps>(
  function MenuCheckboxItem({ className, children, ...props }, ref) {
    return (
      <BaseMenu.CheckboxItem
        ref={ref}
        data-slot="menu-checkbox-item"
        className={mergeClassName(rowClasses, className)}
        {...props}
      >
        {children}
        <BaseMenu.CheckboxItemIndicator
          data-slot="menu-checkbox-item-indicator"
          className={popupClasses.itemIndicator}
        >
          <CheckIcon aria-hidden="true" />
        </BaseMenu.CheckboxItemIndicator>
      </BaseMenu.CheckboxItem>
    );
  },
);

// Base UI's own default for a group without a value: it can be anything.
type AnyValue = BaseMenu.RadioGroup.Props["value"];
export type MenuRadioGroupProps<Value = AnyValue> = BaseMenu.RadioGroup.Props<Value>;

/** Holds the MenuRadioItems of one choice, and which of them is chosen. */
export const MenuRadioGroup = forwardRef<HTMLDivElement, MenuRadioGroupProps>(
  function MenuRadioGroup(props, ref) {
    return <BaseMenu.RadioGroup ref={ref} data-slot="menu-radio-group" {...props} />;
  },
  // forwardRef drops the type parameter, which ties `value` to what onValueChange is called with.
) as <Value = AnyValue>(
  props: MenuRadioGroupProps<Value> & RefAttributes<HTMLDivElement>,
) => ReactElement;

export type MenuRadioItemProps = BaseMenu.RadioItem.Props;

/**
 * One option of a MenuRadioGroup, chosen by its `value`. The menu stays open, unless you pass
 * `closeOnClick`.
 */
export const MenuRadioItem = forwardRef<HTMLDivElement, MenuRadioItemProps>(function MenuRadioItem(
  { className, children, ...props },
  ref,
) {
  return (
    <BaseMenu.RadioItem
      ref={ref}
      data-slot="menu-radio-item"
      className={mergeClassName(rowClasses, className)}
      {...props}
    >
      {children}
      <BaseMenu.RadioItemIndicator
        data-slot="menu-radio-item-indicator"
        className={cn(popupClasses.itemIndicator, "[&>svg]:size-2 [&>svg]:fill-current")}
      >
        <CircleIcon aria-hidden="true" />
      </BaseMenu.RadioItemIndicator>
    </BaseMenu.RadioItem>
  );
});

export type MenuGroupProps = BaseMenu.Group.Props;

/** Items that belong together. A MenuGroupLabel inside names them. */
export const MenuGroup = forwardRef<HTMLDivElement, MenuGroupProps>(function MenuGroup(props, ref) {
  return <BaseMenu.Group ref={ref} data-slot="menu-group" {...props} />;
});

export type MenuGroupLabelProps = BaseMenu.GroupLabel.Props;

/**
 * The heading of a group, read out with its items. Must sit inside a MenuGroup or a
 * MenuRadioGroup: anywhere else the menu throws when it opens.
 */
export const MenuGroupLabel = forwardRef<HTMLDivElement, MenuGroupLabelProps>(
  function MenuGroupLabel({ className, ...props }, ref) {
    return (
      <BaseMenu.GroupLabel
        ref={ref}
        data-slot="menu-group-label"
        className={mergeClassName(popupClasses.groupLabel, className)}
        {...props}
      />
    );
  },
);

export type MenuSeparatorProps = BaseMenu.Separator.Props;

export const MenuSeparator = forwardRef<HTMLDivElement, MenuSeparatorProps>(function MenuSeparator(
  { className, ...props },
  ref,
) {
  return (
    <BaseMenu.Separator
      ref={ref}
      data-slot="menu-separator"
      className={mergeClassName(popupClasses.separator, className)}
      {...props}
    />
  );
});

/** Holds the open state of a submenu. Put a MenuSubTrigger and a MenuContent inside. */
export const MenuSub = BaseMenu.SubmenuRoot;
export type MenuSubProps = BaseMenu.SubmenuRoot.Props;

export type MenuSubTriggerProps = BaseMenu.SubmenuTrigger.Props;

/** The item that opens a submenu, with an arrow at its end. Goes first in a MenuSub. */
export const MenuSubTrigger = forwardRef<HTMLDivElement, MenuSubTriggerProps>(
  function MenuSubTrigger({ className, children, ...props }, ref) {
    return (
      <BaseMenu.SubmenuTrigger
        ref={ref}
        data-slot="menu-sub-trigger"
        className={mergeClassName(
          cn(
            itemClasses,
            "data-popup-open:bg-muted data-popup-open:inset-ring data-popup-open:inset-ring-input",
            "forced-colors:data-popup-open:bg-[Highlight] forced-colors:data-popup-open:text-[HighlightText] forced-colors:data-popup-open:forced-color-adjust-none forced-colors:data-popup-open:inset-ring-0 forced-colors:data-popup-open:**:bg-transparent",
          ),
          className,
        )}
        {...props}
      >
        {children}
        <ChevronRightIcon
          aria-hidden="true"
          data-slot="menu-sub-icon"
          className="ms-auto rtl:rotate-180"
        />
      </BaseMenu.SubmenuTrigger>
    );
  },
);

export type MenuShortcutProps = PartProps<"span">;

/** The keys that run an item, shown at its end. Decoration only: it binds no keys. */
export const MenuShortcut = forwardRef<HTMLSpanElement, MenuShortcutProps>(function MenuShortcut(
  { children, ...props },
  ref,
) {
  return usePart(
    "span",
    "menu-shortcut",
    "ms-auto shrink-0 ps-4 text-muted-foreground text-xs tracking-widest",
    // `bdi` keeps the keys in order in a right-to-left page. On the padded span itself, WebKit
    // would draw them a padding's width away from the item's end.
    { ...props, children: <bdi>{children}</bdi> },
    ref,
  );
});
