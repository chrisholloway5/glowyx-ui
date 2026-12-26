"use client";

import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { cn } from "cn";
import { type ForwardedRef, forwardRef, type RefCallback } from "react";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import {
  TabMenuItem,
  type TabsListLabels,
  TabsRow,
  TabsVerticalContext,
  useTabClasses,
  useTabPlace,
} from "../../lib/tabs-row.js";

export type TabsProps = BaseTabs.Root.Props;

/** Holds the selected tab. Choose the layout with `orientation`. */
export const Tabs = forwardRef<HTMLDivElement, TabsProps>(function Tabs(
  { className, ...props },
  ref,
) {
  return (
    <TabsVerticalContext.Provider value={props.orientation === "vertical"}>
      <BaseTabs.Root
        ref={ref}
        data-slot="tabs"
        className={mergeClassName(
          [
            "flex min-w-0 gap-3 data-[orientation=horizontal]:flex-col",
            // Enclosed tabs stand on their panel.
            "has-[>[data-slot^=tabs-list][data-variant=enclosed]]:gap-0",
          ],
          className,
        )}
        {...props}
      />
    </TabsVerticalContext.Provider>
  );
});

export interface TabsListOwnProps {
  /**
   * How it looks: `"pill"` raises the selected tab on a grey tray, `"line"` underlines it on a thin
   * line, `"ghost"` fills it and has no tray, `"enclosed"` opens it into a panel with a border. Default
   * `"pill"`.
   */
  variant?: "pill" | "line" | "ghost" | "enclosed" | undefined;
  /** The height of the list, as Button's: 32, 40 or 44px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Shares the whole width out among the tabs. A vertical list ignores it. Default `false`. */
  fullWidth?: boolean | undefined;
  /**
   * What helps people when the tabs don't fit: `"clip"` lets the row scroll and shows nothing,
   * `"arrows"` puts two buttons beside it that move it, `"menu"` puts the last tabs into a menu, never the
   * selected one. A vertical list always scrolls. Default `"clip"`.
   */
  overflow?: "clip" | "arrows" | "menu" | undefined;
  /** The words that the list writes itself, with `overflow="menu"`. */
  labels?: Partial<TabsListLabels> | undefined;
}
export type TabsListProps = BaseTabs.List.Props & TabsListOwnProps;

/** What every list has, whatever its variant. */
const listClasses = (state: BaseTabs.List.State) =>
  cn(
    "inline-flex max-w-full shrink-0 items-center gap-(--glowyx-tabs-gap,--spacing(1)) overflow-x-auto scroll-px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
    "data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch",
    // Only as tall as its tabs, and no taller than Tabs. By state, as a data variant would beat the caller's self-stretch.
    state.orientation === "vertical" ? "max-h-full self-start" : "",
  );

/**
 * The row of tabs. `activateOnFocus` defaults to true, where Base UI's default is false: the
 * arrow keys show each tab's panel as they reach it.
 */
export const TabsList = forwardRef<HTMLDivElement, TabsListProps>(function TabsList(
  {
    variant = "pill",
    size = "md",
    fullWidth = false,
    overflow = "clip",
    labels,
    activateOnFocus = true,
    ...props
  },
  ref,
) {
  return (
    <TabsRow
      ref={ref}
      variant={variant}
      size={size}
      fullWidth={fullWidth}
      overflow={overflow}
      labels={labels}
      shared={listClasses}
      activateOnFocus={activateOnFocus}
      {...props}
    />
  );
});

export type TabsTriggerProps = BaseTabs.Tab.Props;

/** One tab. Its `value` names the `TabsContent` it shows. */
export const TabsTrigger = forwardRef<HTMLButtonElement, TabsTriggerProps>(function TabsTrigger(
  { className, ...props },
  forwardedRef,
) {
  const place = useTabPlace();
  const look = useTabClasses();
  const ref = useMergedRefs<HTMLElement>(place.ref, forwardedRef as ForwardedRef<HTMLElement>);
  if (place.as === "menu") {
    return <TabMenuItem disabled={props.disabled ?? false}>{props.children}</TabMenuItem>;
  }
  return (
    <BaseTabs.Tab
      ref={ref as RefCallback<HTMLButtonElement>}
      data-slot="tabs-trigger"
      className={mergeClassName(
        [
          "relative inline-flex shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center justify-center gap-1.5 whitespace-nowrap font-medium text-muted-foreground focus-visible:outline-hidden transition-[color,background-color,box-shadow] duration-150",
          "hover:text-foreground focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring data-active:text-foreground",
          look,
          "data-[orientation=vertical]:justify-start",
          // disabled: is for a disabled fieldset, which sets no data-disabled on the tabs in it.
          "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) disabled:opacity-50 data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50",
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
          place.className ?? "",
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
          "min-w-0 flex-1 wrap-break-word rounded-md focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
          // The panel that enclosed tabs open into. The caller's p-0 wins, and `:not(br)`, which fits it and
          // weighs as much as one element, wins against the reset in styles.css.
          "[:where([data-slot=tabs]>&:is([data-slot^=tabs-list][data-variant=enclosed]~:where(&),:has(~[data-slot^=tabs-list][data-variant=enclosed]))):not(br)]:border [:where([data-slot=tabs]>&:is([data-slot^=tabs-list][data-variant=enclosed]~:where(&),:has(~[data-slot^=tabs-list][data-variant=enclosed])))]:border-border",
          "[:where([data-slot=tabs]>&:is([data-slot^=tabs-list][data-variant=enclosed]~:where(&),:has(~[data-slot^=tabs-list][data-variant=enclosed])))]:bg-card [:where([data-slot=tabs]>&:is([data-slot^=tabs-list][data-variant=enclosed]~:where(&),:has(~[data-slot^=tabs-list][data-variant=enclosed]))):not(br)]:p-4 [:where([data-slot=tabs]>&:is([data-slot^=tabs-list][data-variant=enclosed]~:where(&),:has(~[data-slot^=tabs-list][data-variant=enclosed])))]:text-card-foreground",
        ],
        className,
      )}
      {...props}
    />
  );
});
