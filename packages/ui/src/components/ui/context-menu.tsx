"use client";

import { ContextMenu as BaseContextMenu } from "@base-ui/react/context-menu";
import { forwardRef } from "react";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { menuContentClasses } from "./menu.js";

/** Holds the open state of a menu that opens at the pointer. Its items are Menu's parts. */
export const ContextMenu = BaseContextMenu.Root;
export type ContextMenuProps = BaseContextMenu.Root.Props;

export type ContextMenuTriggerProps = BaseContextMenu.Trigger.Props;

/** The area that opens the menu on right-click or long press. Carries no classes of its own. */
export const ContextMenuTrigger = forwardRef<HTMLDivElement, ContextMenuTriggerProps>(
  function ContextMenuTrigger({ className, ...props }, ref) {
    return (
      <BaseContextMenu.Trigger
        ref={ref}
        data-slot="context-menu-trigger"
        className={mergeClassName("", className)}
        {...props}
      />
    );
  },
);

export interface ContextMenuContentProps
  extends BaseContextMenu.Popup.Props,
    Pick<
      BaseContextMenu.Positioner.Props,
      "side" | "sideOffset" | "align" | "alignOffset" | "collisionPadding"
    >,
    Pick<BaseContextMenu.Portal.Props, "container"> {}

export const ContextMenuContent = forwardRef<HTMLDivElement, ContextMenuContentProps>(
  function ContextMenuContent(
    { className, side, sideOffset, align, alignOffset, collisionPadding, container, ...props },
    ref,
  ) {
    return (
      <BaseContextMenu.Portal container={container}>
        <BaseContextMenu.Positioner
          data-slot="context-menu-positioner"
          className={popupClasses.positioner}
          side={side}
          sideOffset={sideOffset}
          align={align}
          alignOffset={alignOffset}
          collisionPadding={collisionPadding}
        >
          <BaseContextMenu.Popup
            ref={ref}
            data-slot="context-menu-content"
            className={mergeClassName(menuContentClasses, className)}
            {...props}
          />
        </BaseContextMenu.Positioner>
      </BaseContextMenu.Portal>
    );
  },
);
