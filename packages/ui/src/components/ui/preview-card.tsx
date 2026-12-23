"use client";

import { PreviewCard as BasePreviewCard } from "@base-ui/react/preview-card";
import { cn } from "cn";
import { forwardRef } from "react";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { popupClasses } from "../../lib/popup-styles.js";

/** Holds the open state of a link and the preview of where it goes. */
export const PreviewCard = BasePreviewCard.Root;
export type PreviewCardProps = BasePreviewCard.Root.Props;

export type PreviewCardTriggerProps = BasePreviewCard.Trigger.Props;

/** The link. Its colour is inherited, so it reads as part of the sentence around it. */
export const PreviewCardTrigger = forwardRef<HTMLAnchorElement, PreviewCardTriggerProps>(
  function PreviewCardTrigger({ className, ...props }, ref) {
    return (
      <BasePreviewCard.Trigger
        ref={ref}
        data-slot="preview-card-trigger"
        className={mergeClassName(
          "rounded-xs font-medium underline underline-offset-4 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring",
          className,
        )}
        {...props}
      />
    );
  },
);

export interface PreviewCardContentProps
  extends BasePreviewCard.Popup.Props,
    Pick<
      BasePreviewCard.Positioner.Props,
      "side" | "sideOffset" | "align" | "alignOffset" | "collisionPadding" | "anchor"
    >,
    Pick<BasePreviewCard.Portal.Props, "container"> {}

export const PreviewCardContent = forwardRef<HTMLDivElement, PreviewCardContentProps>(
  function PreviewCardContent(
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
      <BasePreviewCard.Portal container={container}>
        <BasePreviewCard.Positioner
          data-slot="preview-card-positioner"
          className={popupClasses.positioner}
          side={side}
          sideOffset={sideOffset}
          align={align}
          alignOffset={alignOffset}
          collisionPadding={collisionPadding}
          anchor={anchor}
        >
          <BasePreviewCard.Popup
            ref={ref}
            data-slot="preview-card-content"
            className={mergeClassName(
              cn(popupClasses.surface, "max-h-(--available-height) w-80 overflow-y-auto p-4"),
              className,
            )}
            {...props}
          />
        </BasePreviewCard.Positioner>
      </BasePreviewCard.Portal>
    );
  },
);
