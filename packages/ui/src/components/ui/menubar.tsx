"use client";

import { Menu as BaseMenu } from "@base-ui/react/menu";
import { Menubar as BaseMenubar } from "@base-ui/react/menubar";
import { cn } from "cn";
import {
  Children,
  createContext,
  Fragment,
  forwardRef,
  isValidElement,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type RefCallback,
  useContext,
  useState,
} from "react";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useOverflowItems } from "../../hooks/use-overflow-items.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { MenuContent, MenuSubTrigger } from "./menu.js";
import { ScrollFade } from "./scroll-fade.js";

export interface MenubarOwnProps {
  /** Accessible name of the bar, such as "Document". */
  label: string;
  /** The height of a word: `"sm"` 28px, `"md"` 32px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** `"framed"` draws a hairline around the bar. Default `"plain"`. */
  variant?: "plain" | "framed" | undefined;
  /**
   * What a bar does that has no room for all its words: `"menu"` moves the last ones into a menu named
   * "More", `"scroll"` lets it scroll. Default `"menu"`. A vertical bar does neither.
   */
  overflow?: "menu" | "scroll" | undefined;
  /** The word for the menu that holds what has no room. Default "More". */
  moreLabel?: ReactNode | undefined;
}
export type MenubarProps = MenubarOwnProps & BaseMenubar.Props;

interface Bar {
  size: "sm" | "md";
  isVertical: boolean;
}
const BarContext = createContext<Bar>({ size: "md", isVertical: false });

/** Where a menu stands: in the bar, there but out of sight, or as a submenu under "More". */
interface Place {
  in: "bar" | "away" | "more";
  /** For its word in the bar, which is measured. */
  ref?: RefCallback<HTMLElement> | undefined;
}
const PlaceContext = createContext<Place>({ in: "bar" });

/** The menus among the children, also those in a fragment. */
function menusOf(children: ReactNode): ReactNode[] {
  return Children.toArray(children).flatMap((child) =>
    isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
      ? menusOf(child.props.children)
      : [child],
  );
}

/** A letter moves on to the next word that begins with it. */
function jumpToLetter(event: KeyboardEvent<HTMLElement>): void {
  const { key, currentTarget: bar, nativeEvent } = event;
  if (key.length !== 1 || key === " " || nativeEvent.isComposing) return;
  if (event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
  const words = [...bar.querySelectorAll<HTMLElement>("[data-slot=menubar-trigger]")].filter(
    (word) => !word.inert && !word.matches(":disabled"),
  );
  // React passes on what is typed in an open menu too, which has letters of its own.
  const at = words.indexOf(event.target as HTMLElement);
  if (at === -1) return;
  const letter = key.toLocaleLowerCase();
  [...words.slice(at + 1), ...words.slice(0, at)]
    .find((word) => word.textContent?.trim().toLocaleLowerCase().startsWith(letter))
    ?.focus();
}

/**
 * A row of menus for an app that works like a desktop program: File, Edit, View. Its children are
 * `MenubarMenu`s, and each may come from a component of your own. Once one is open, the pointer and the
 * arrow keys open the next.
 *
 * For the pages of a website use links in a `nav`, not this: screen readers announce a program's menu.
 */
export const Menubar = forwardRef<HTMLDivElement, MenubarProps>(function Menubar(
  {
    label,
    size = "md",
    variant = "plain",
    overflow = "menu",
    moreLabel = "More",
    orientation = "horizontal",
    className,
    children,
    render,
    onKeyDown,
    ...props
  },
  forwardedRef,
) {
  const isVertical = orientation === "vertical";
  const folds = overflow === "menu" && !isVertical;
  const scrolls = overflow === "scroll" && !isVertical;
  const hydrated = useHydrated();
  const menus = menusOf(children);
  const {
    ref: rowRef,
    itemRef,
    moreRef,
    hidden,
  } = useOverflowItems({
    count: menus.length,
    priority: () => (folds ? 0 : Number.POSITIVE_INFINITY),
  });
  const ref = useMergedRefs<HTMLDivElement>(forwardedRef, rowRef);

  return (
    <BarContext.Provider value={{ size, isVertical }}>
      <BaseMenubar
        ref={ref}
        data-slot="menubar"
        data-variant={variant}
        data-size={size}
        aria-label={label}
        orientation={orientation}
        render={
          scrolls ? (
            <ScrollFade
              axis="x"
              render={render as ReactElement}
              className="[scrollbar-width:none]"
            />
          ) : (
            render
          )
        }
        className={mergeClassName(
          cn(
            "relative flex min-w-0 max-w-full gap-0.5",
            isVertical ? "flex-col py-1" : "items-center px-1",
            // Once something is hidden, it has to know how much room there is for it to come back.
            hidden.size > 0 ? "w-full" : "w-fit",
            // Until it is known what fits, or the page would scroll sideways. Then the focus ring needs
            // the room.
            folds && !hydrated && "overflow-hidden",
            variant === "framed" &&
              "rounded-(--glowyx-menubar-radius,--theme(--radius-md)) border border-border bg-background",
          ),
          className,
        )}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          jumpToLetter(event);
        }}
        {...props}
      >
        {menus.map((menu, index) => (
          <PlaceContext.Provider
            // biome-ignore lint/suspicious/noArrayIndexKey: toArray gave each menu its own key, inside
            key={index}
            value={{ in: hidden.has(index) ? "away" : "bar", ref: itemRef(index) }}
          >
            {menu}
          </PlaceContext.Provider>
        ))}
        {hidden.size > 0 && (
          <MenubarMenu>
            <MenubarTrigger ref={moreRef}>{moreLabel}</MenubarTrigger>
            <MenuContent>
              <PlaceContext.Provider value={{ in: "more" }}>
                {[...hidden].map((index) => menus[index])}
              </PlaceContext.Provider>
            </MenuContent>
          </MenubarMenu>
        )}
      </BaseMenubar>
    </BarContext.Provider>
  );
});

export type MenubarMenuProps = Omit<BaseMenu.Root.Props, "children"> & {
  /** A `MenubarTrigger` and a `MenuContent`. */
  children?: ReactNode | undefined;
};

/** One menu of the bar, with the props of `Menu`: a `MenubarTrigger` and a `MenuContent` go inside. */
export function MenubarMenu({ children, ...props }: MenubarMenuProps) {
  const place = useContext(PlaceContext);
  const isHidden = place.in === "away";
  const [wasHidden, setWasHidden] = useState(false);
  // Going out of sight it starts anew, or its menu would stay open there. Not on the way back: then its
  // word may have the focus already.
  const [hides, setHides] = useState(0);
  if (isHidden !== wasHidden) {
    setWasHidden(isHidden);
    if (isHidden) setHides(hides + 1);
  }
  if (place.in === "more") {
    // eslint-disable-next-line -- it is only kept out of the rest
    const { modal, openOnHover, handle, triggerId, defaultTriggerId, ...own } =
      props as BaseMenu.Root.Props & { openOnHover?: unknown };
    return <BaseMenu.SubmenuRoot {...own}>{children}</BaseMenu.SubmenuRoot>;
  }
  // Out of sight it stands for its width alone, and what is open is open under "More".
  const closed = isHidden && {
    open: props.open === undefined ? undefined : false,
    defaultOpen: false,
    onOpenChange: undefined,
  };
  return (
    <BaseMenu.Root key={hides} {...props} {...closed}>
      {children}
    </BaseMenu.Root>
  );
}

export type MenubarTriggerProps = BaseMenu.Trigger.Props;

const triggerClasses = [
  // The word is a pill inside of it. So the menu keeps clear of the bar's edge, and the pointer never
  // falls between two words.
  "relative isolate flex shrink-0 cursor-default select-none items-center whitespace-nowrap bg-transparent font-medium text-foreground",
  "before:absolute before:-z-1 before:rounded-sm",
  "hover:before:bg-muted data-popup-open:before:bg-muted",
  "focus-visible:outline-hidden focus-visible:before:ring-(length:--glowyx-ring-width,3px) focus-visible:before:ring-ring",
  "disabled:pointer-events-none disabled:opacity-50 data-disabled:pointer-events-none data-disabled:opacity-50",
  "[&>svg]:size-4 [&>svg]:shrink-0 gap-1.5",
  // Forced colours: the open word is a selection.
  "forced-colors:data-popup-open:text-[HighlightText] forced-colors:data-popup-open:forced-color-adjust-none forced-colors:data-popup-open:before:bg-[Highlight]",
  "forced-colors:focus-visible:before:outline-2 forced-colors:focus-visible:before:outline-[Highlight]",
  "forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100",
];

const triggerSizes = { sm: "text-[0.8125rem]", md: "text-sm" };
const across = {
  sm: "h-(--glowyx-menubar-height,--spacing(9)) px-2",
  md: "h-(--glowyx-menubar-height,--spacing(10)) px-2.5",
};
const upright = { sm: "h-7 px-3", md: "h-8 px-3.5" };

/** The word in the bar that opens a menu. */
export const MenubarTrigger = forwardRef<HTMLButtonElement, MenubarTriggerProps>(
  function MenubarTrigger({ className, ...props }, forwardedRef) {
    const { size, isVertical } = useContext(BarContext);
    const place = useContext(PlaceContext);
    const ref = useMergedRefs<HTMLElement>(place.ref, forwardedRef as RefCallback<HTMLElement>);
    if (place.in === "more") {
      // What names a word goes with it. The rest was made for a button in the bar.
      return (
        <MenuSubTrigger
          disabled={props.disabled}
          title={props.title}
          aria-label={props["aria-label"]}
          aria-labelledby={props["aria-labelledby"]}
          aria-describedby={props["aria-describedby"]}
        >
          {props.children}
        </MenuSubTrigger>
      );
    }
    return (
      <BaseMenu.Trigger
        ref={ref}
        data-slot="menubar-trigger"
        className={mergeClassName(
          cn(
            triggerClasses,
            triggerSizes[size],
            isVertical
              ? [upright[size], "before:inset-x-1 before:inset-y-0"]
              : [across[size], "before:inset-x-0 before:inset-y-1"],
          ),
          className,
        )}
        {...props}
      />
    );
  },
);
