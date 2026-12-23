"use client";

import { Menu as BaseMenu } from "@base-ui/react/menu";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { CheckIcon, ChevronRightIcon, CircleIcon } from "lucide-react";
import { forwardRef } from "react";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { popupClasses } from "../../lib/popup-styles.js";

/** Holds the open state of a menu and the button that opens it. */
export const Menu = BaseMenu.Root;
export type MenuProps = BaseMenu.Root.Props;

export type MenuTriggerProps = BaseMenu.Trigger.Props;

/** Carries no classes of its own: style it with `render={<Button … />}`. */
export const MenuTrigger = forwardRef<HTMLButtonElement, MenuTriggerProps>(function MenuTrigger(
  { className, ...props },
  ref,
) {
  return (
    <BaseMenu.Trigger
      ref={ref}
      data-slot="menu-trigger"
      className={mergeClassName("", className)}
      {...props}
    />
  );
});

/** The popup's classes, which the context menu's popup shares. */
export const menuContentClasses = cn(
  popupClasses.surface,
  "min-w-32 max-h-(--available-height) overflow-y-auto",
);

export interface MenuContentProps
  extends BaseMenu.Popup.Props,
    Pick<
      BaseMenu.Positioner.Props,
      "side" | "sideOffset" | "align" | "alignOffset" | "collisionPadding" | "anchor"
    >,
    Pick<BaseMenu.Portal.Props, "container"> {}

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
    <BaseMenu.Portal container={container}>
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
const itemClasses = cn(popupClasses.item, "pr-2 [&_svg]:size-4 [&_svg]:shrink-0");

export interface MenuItemProps extends BaseMenu.Item.Props {
  variant?: "default" | "destructive";
}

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

export type MenuLinkItemProps = BaseMenu.LinkItem.Props;

/** An item that goes to another page. */
export const MenuLinkItem = forwardRef<HTMLAnchorElement, MenuLinkItemProps>(function MenuLinkItem(
  { className, ...props },
  ref,
) {
  return (
    <BaseMenu.LinkItem
      ref={ref}
      data-slot="menu-link-item"
      className={mergeClassName(itemClasses, className)}
      {...props}
    />
  );
});

export type MenuCheckboxItemProps = BaseMenu.CheckboxItem.Props;

export const MenuCheckboxItem = forwardRef<HTMLDivElement, MenuCheckboxItemProps>(
  function MenuCheckboxItem({ className, children, ...props }, ref) {
    return (
      <BaseMenu.CheckboxItem
        ref={ref}
        data-slot="menu-checkbox-item"
        className={mergeClassName(popupClasses.item, className)}
        {...props}
      >
        {children}
        <BaseMenu.CheckboxItemIndicator
          data-slot="menu-checkbox-item-indicator"
          className={popupClasses.itemIndicator}
        >
          <CheckIcon aria-hidden="true" className="size-4" />
        </BaseMenu.CheckboxItemIndicator>
      </BaseMenu.CheckboxItem>
    );
  },
);

export type MenuRadioGroupProps = BaseMenu.RadioGroup.Props;

export const MenuRadioGroup = forwardRef<HTMLDivElement, MenuRadioGroupProps>(
  function MenuRadioGroup({ className, ...props }, ref) {
    return (
      <BaseMenu.RadioGroup
        ref={ref}
        data-slot="menu-radio-group"
        className={mergeClassName("", className)}
        {...props}
      />
    );
  },
);

export type MenuRadioItemProps = BaseMenu.RadioItem.Props;

export const MenuRadioItem = forwardRef<HTMLDivElement, MenuRadioItemProps>(function MenuRadioItem(
  { className, children, ...props },
  ref,
) {
  return (
    <BaseMenu.RadioItem
      ref={ref}
      data-slot="menu-radio-item"
      className={mergeClassName(popupClasses.item, className)}
      {...props}
    >
      {children}
      <BaseMenu.RadioItemIndicator
        data-slot="menu-radio-item-indicator"
        className={popupClasses.itemIndicator}
      >
        <CircleIcon aria-hidden="true" className="size-2 fill-current" />
      </BaseMenu.RadioItemIndicator>
    </BaseMenu.RadioItem>
  );
});

export type MenuGroupProps = BaseMenu.Group.Props;

export const MenuGroup = forwardRef<HTMLDivElement, MenuGroupProps>(function MenuGroup(
  { className, ...props },
  ref,
) {
  return (
    <BaseMenu.Group
      ref={ref}
      data-slot="menu-group"
      className={mergeClassName("", className)}
      {...props}
    />
  );
});

export type MenuGroupLabelProps = BaseMenu.GroupLabel.Props;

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

export const MenuSubTrigger = forwardRef<HTMLDivElement, MenuSubTriggerProps>(
  function MenuSubTrigger({ className, children, ...props }, ref) {
    return (
      <BaseMenu.SubmenuTrigger
        ref={ref}
        data-slot="menu-sub-trigger"
        className={mergeClassName(cn(itemClasses, "data-popup-open:bg-muted"), className)}
        {...props}
      >
        {children}
        <ChevronRightIcon aria-hidden="true" className="ml-auto" />
      </BaseMenu.SubmenuTrigger>
    );
  },
);

export type MenuShortcutProps = Omit<useRender.ComponentProps<"span">, "ref">;

/** The keys that run an item, shown at its right edge. Decoration only: it binds no keys. */
export const MenuShortcut = forwardRef<HTMLSpanElement, MenuShortcutProps>(function MenuShortcut(
  { render, className, ...props },
  ref,
) {
  const own: Record<string, unknown> = {
    "data-slot": "menu-shortcut",
    className: cn("ml-auto pl-4 text-muted-foreground text-xs tracking-widest", className),
  };
  return useRender({ defaultTagName: "span", render, ref, props: mergeProps<"span">(own, props) });
});
