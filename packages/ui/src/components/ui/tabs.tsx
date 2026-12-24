"use client";

import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { forwardRef } from "react";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import { mergeClassName } from "../../lib/merge-class-name.js";

export type TabsProps = BaseTabs.Root.Props;

/** Holds the selected tab. Choose the layout with `orientation`. */
export const Tabs = forwardRef<HTMLDivElement, TabsProps>(function Tabs(
  { className, ...props },
  ref,
) {
  return (
    <BaseTabs.Root
      ref={ref}
      data-slot="tabs"
      className={mergeClassName(
        ["flex min-w-0 gap-3 data-[orientation=horizontal]:flex-col"],
        className,
      )}
      {...props}
    />
  );
});

export type TabsListProps = BaseTabs.List.Props;

/**
 * The row of tabs. `activateOnFocus` defaults to true, where Base UI's default is false: the
 * arrow keys show each tab's panel as they reach it.
 */
export const TabsList = forwardRef<HTMLDivElement, TabsListProps>(function TabsList(
  { className, activateOnFocus = true, ...props },
  ref,
) {
  return (
    <BaseTabs.List
      ref={ref}
      data-slot="tabs-list"
      activateOnFocus={activateOnFocus}
      className={(state) =>
        mergeClassName(
          [
            "inline-flex w-fit max-w-full shrink-0 items-center gap-1 overflow-x-auto rounded-[calc(var(--radius)*4)] bg-muted p-1 scroll-px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
            "data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch data-[orientation=vertical]:rounded-xl",
            // Only as tall as its tabs, and no taller than Tabs. By state, as a data variant would beat the caller's self-stretch.
            state.orientation === "vertical" ? "max-h-full self-start" : "",
            // Forced colours drop the fill. The padding keeps the edge clear of a tab's focus outline.
            "forced-colors:border forced-colors:border-[CanvasText] forced-colors:p-1.5 forced-colors:scroll-px-1.5",
          ],
          className,
        )(state)
      }
      {...props}
    />
  );
});

export type TabsTriggerProps = BaseTabs.Tab.Props;

/** One tab. Its `value` names the `TabsContent` it shows. */
export const TabsTrigger = forwardRef<HTMLButtonElement, TabsTriggerProps>(function TabsTrigger(
  { className, ...props },
  ref,
) {
  return (
    <BaseTabs.Tab
      ref={ref}
      data-slot="tabs-trigger"
      className={mergeClassName(
        [
          "relative inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-[calc(var(--radius)*4)] px-3.5 font-medium text-muted-foreground text-sm focus-visible:outline-hidden transition-[color,background-color,box-shadow] duration-150",
          "hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring",
          "data-active:bg-background data-active:text-foreground data-active:shadow-foreground/6 data-active:shadow-xs",
          "after:pointer-events-none after:absolute after:inset-x-3 after:bottom-0.5 after:h-0.5 after:rounded-full after:bg-primary after:opacity-0 data-active:after:opacity-100",
          "data-[orientation=vertical]:justify-start",
          // disabled: is for a disabled fieldset, which sets no data-disabled on the tabs in it.
          "disabled:cursor-not-allowed disabled:opacity-50 data-disabled:cursor-not-allowed data-disabled:opacity-50",
          "not-forced-colors:disabled:not-data-active:hover:text-muted-foreground",
          "not-forced-colors:data-disabled:not-data-active:hover:text-muted-foreground",
          // Forced colours drop the fills and the ring, so the selected tab is drawn as a selection.
          "data-active:forced-color-adjust-none forced-colors:data-active:bg-[Highlight] forced-colors:data-active:text-[HighlightText] forced-colors:data-active:[box-shadow:none] forced-colors:data-active:focus-visible:outline-[CanvasText] forced-colors:after:bg-current",
          // What is inside takes the tab's colours: a count or a Badge would keep its own on the Highlight.
          "forced-colors:data-active:**:border-current! forced-colors:data-active:**:bg-transparent! forced-colors:data-active:**:text-inherit!",
          "forced-colors:disabled:text-[GrayText] forced-colors:disabled:opacity-100",
          "forced-colors:data-active:disabled:bg-[GrayText] forced-colors:data-active:disabled:text-[Canvas]",
          "forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100",
          "forced-colors:data-active:data-disabled:bg-[GrayText] forced-colors:data-active:data-disabled:text-[Canvas]",
          "motion-reduce:transition-none [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
        ],
        className,
      )}
      {...props}
    />
  );
});

export type TabsContentProps = BaseTabs.Panel.Props;

/**
 * The panel of the tab with the same `value`. It leaves the page while another tab is selected,
 * unless `keepMounted` is set.
 */
export const TabsContent = forwardRef<HTMLDivElement, TabsContentProps>(function TabsContent(
  { className, ...props },
  ref,
) {
  return (
    <BaseTabs.Panel
      ref={ref}
      data-slot="tabs-content"
      className={mergeClassName(
        [
          holdHiddenInputs,
          "min-w-0 flex-1 wrap-break-word rounded-md focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring",
        ],
        className,
      )}
      {...props}
    />
  );
});
