"use client";

import { PreviewCard as BasePreviewCard } from "@base-ui/react/preview-card";
import { cn } from "cn";
import { forwardRef, type ReactElement, type RefAttributes } from "react";
import { useThemeScope } from "../../hooks/use-theme-scope.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { withoutScript } from "../../lib/script-address.js";

/** Holds the open state of a link and the preview of where it goes. */
export const PreviewCard = BasePreviewCard.Root;
export type PreviewCardProps<Payload = unknown> = BasePreviewCard.Root.Props<Payload>;

export type PreviewCardTriggerProps<Payload = unknown> = BasePreviewCard.Trigger.Props<Payload>;

/** The link. Its colour is inherited, so it reads as part of the sentence around it. */
export const PreviewCardTrigger = forwardRef<HTMLAnchorElement, PreviewCardTriggerProps>(
  function PreviewCardTrigger({ className, ...props }, ref) {
    return (
      <BasePreviewCard.Trigger
        ref={ref}
        data-slot="preview-card-trigger"
        className={mergeClassName(
          "rounded-xs font-medium underline underline-offset-4 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
          className,
        )}
        {...withoutScript(props)}
      />
    );
  },
) as <Payload = unknown>(
  props: PreviewCardTriggerProps<Payload> & RefAttributes<HTMLAnchorElement>,
) => ReactElement;

export interface PreviewCardContentProps
  extends BasePreviewCard.Popup.Props,
    Pick<
      BasePreviewCard.Positioner.Props,
      "side" | "sideOffset" | "align" | "alignOffset" | "collisionPadding" | "anchor"
    >,
    Pick<BasePreviewCard.Portal.Props, "container"> {}

/** The card, for sighted mouse and keyboard users: put nothing in it that the linked page doesn't have. */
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
      <BasePreviewCard.Portal container={container} className={useThemeScope()}>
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
              cn(
                popupClasses.surface,
                // `relative` holds what is absolute inside it, such as `sr-only` text, which would
                // escape the scrolling and make the page longer.
                "relative max-h-(--available-height) w-(--glowyx-preview-card-width,--spacing(80)) overflow-y-auto p-(--glowyx-preview-card-pad,--spacing(4)) rounded-(--glowyx-preview-card-radius,var(--glowyx-radius-popup,--theme(--radius-lg)))",
                // Browsers draw a scrollbar's track square, over the round corners.
                "[scrollbar-color:var(--input)_transparent]",
              ),
              className,
            )}
            {...props}
          />
        </BasePreviewCard.Positioner>
      </BasePreviewCard.Portal>
    );
  },
);
