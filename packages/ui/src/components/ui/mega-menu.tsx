"use client";

import { NavigationMenu as BaseNavigationMenu } from "@base-ui/react/navigation-menu";
import { cn } from "cn";
import { ArrowUpRightIcon, ChevronRightIcon } from "lucide-react";
import {
  Children,
  createContext,
  Fragment,
  forwardRef,
  isValidElement,
  type PointerEvent,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { navItemClasses } from "../../lib/nav-item-classes.js";
import { typeOf, unwrapElement } from "../../lib/unwrap-element.js";
import { Badge } from "./badge.js";
import { Container, type ContainerOwnProps } from "./container.js";
import {
  NavigationMenuContent,
  type NavigationMenuContentProps,
  NavigationMenuPanelLink,
  type NavigationMenuPanelLinkProps,
} from "./navigation-menu.js";

type Columns = 1 | 2 | 3 | 4 | 5;
type HeadingLevel = 2 | 3 | 4 | 5 | 6;

interface Panel {
  columns: Columns;
  headingLevel: HeadingLevel;
  /** The width of what is in a panel that goes across the window. */
  across: ContainerOwnProps["size"] | null;
}
const PanelContext = createContext<Panel>({ columns: 1, headingLevel: 2, across: null });

const isThere = (node: ReactNode) =>
  node != null &&
  typeof node !== "boolean" &&
  node !== "" &&
  !(Array.isArray(node) && !node.length);

/** The children, out of their fragments and without what isn't there. */
const flatten = (children: ReactNode): ReactNode[] =>
  Children.toArray(children).flatMap((child) => {
    const element = unwrapElement(child);
    return isValidElement<{ children?: ReactNode }>(element) && element.type === Fragment
      ? flatten(element.props.children)
      : [child];
  });

const isA = (part: unknown, node: ReactNode): boolean => {
  const element = unwrapElement(node);
  return isValidElement(element) && typeOf(element) === part;
};

/** Under More, where all of the menu stands in one narrow list. */
const underMore = {
  plain:
    "in-data-[slot=navigation-menu-more-item]:border-0 in-data-[slot=navigation-menu-more-item]:bg-transparent in-data-[slot=navigation-menu-more-item]:p-0",
  hidden: "in-data-[slot=navigation-menu-more-item]:hidden",
};

export interface MegaMenuPanelOwnProps {
  /**
   * How wide it is: "content" is as wide as its columns and stands under its trigger, "bar" as wide as
   * the header around the menu, and "screen" goes from one edge of the window to the other. Default
   * "content".
   */
  width?: "content" | "bar" | "screen" | undefined;
  /**
   * How many columns stand beside each other. It goes by the panel's own width: where one would get
   * narrower than 11rem there are fewer. Default 3.
   */
  columns?: 1 | 2 | 3 | 4 | 5 | undefined;
  /** How wide the columns get in a "screen" panel, as Container has it. Default "lg", as in Navbar. */
  contentWidth?: ContainerOwnProps["size"] | undefined;
  /** The level of its headings. Default 2. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
}
export type MegaMenuPanelProps = MegaMenuPanelOwnProps &
  Omit<NavigationMenuContentProps, keyof MegaMenuPanelOwnProps>;

const panelWidths = { 1: "w-80", 2: "w-136", 3: "w-192", 4: "w-240", 5: "w-288" };

/**
 * A wide panel, in the place of a `NavigationMenuContent`. It holds `MegaMenuColumn`s, a
 * `MegaMenuFeature` and a `MegaMenuFooter`, or `MegaMenuTabs`.
 */
export const MegaMenuPanel = forwardRef<HTMLDivElement, MegaMenuPanelProps>(function MegaMenuPanel(
  {
    width = "content",
    columns = 3,
    contentWidth = "lg",
    headingLevel = 2,
    className,
    children,
    ...props
  },
  ref,
) {
  const across = width === "screen" ? contentWidth : null;
  const panel = useMemo<Panel>(
    () => ({ columns, headingLevel, across }),
    [columns, headingLevel, across],
  );
  const parts = flatten(children);
  const footers = parts.filter((part) => isA(MegaMenuFooter, part));
  const rest = parts.filter((part) => !footers.includes(part));
  const grid = <Grid>{rest}</Grid>;
  return (
    <PanelContext.Provider value={panel}>
      <NavigationMenuContent
        ref={ref}
        width={width}
        data-columns={columns}
        className={mergeClassName(width === "content" ? panelWidths[columns] : "", className)}
        {...props}
      >
        {rest.length > 0 && (
          <div
            data-slot="mega-menu-body"
            className={cn(across ? "py-6" : "p-4", "in-data-[slot=navigation-menu-more-item]:p-0")}
          >
            {/* The text of the links stands below the logo, and their fill goes beyond it. */}
            {across ? (
              <Container size={across} className="in-data-[slot=navigation-menu-more-item]:px-0">
                <div
                  data-slot="mega-menu-outset"
                  className="-mx-2.5 in-data-[slot=navigation-menu-more-item]:mx-0"
                >
                  {grid}
                </div>
              </Container>
            ) : (
              grid
            )}
          </div>
        )}
        {footers}
      </NavigationMenuContent>
    </PanelContext.Provider>
  );
});

const counts = {
  1: "[--glowyx-mega-menu-columns:1]",
  2: "[--glowyx-mega-menu-columns:2]",
  3: "[--glowyx-mega-menu-columns:3]",
  4: "[--glowyx-mega-menu-columns:4]",
  5: "[--glowyx-mega-menu-columns:5]",
};

/** As many columns as were asked for, and fewer where one would get narrower than 11rem. */
function Grid({ children }: { children: ReactNode }) {
  const { columns } = useContext(PanelContext);
  return (
    <div data-slot="mega-menu-measure" className="@container/mega-menu">
      <div
        data-slot="mega-menu-grid"
        className={cn(
          // Half a pixel less, or a rounded share would leave no room for the last one.
          "grid grid-cols-[repeat(auto-fit,minmax(min(100%,max(11rem,(100%-(var(--glowyx-mega-menu-columns)-1)*1rem)/var(--glowyx-mega-menu-columns)-0.5px)),1fr))] gap-x-4 gap-y-6",
          counts[columns],
        )}
      >
        {children}
      </div>
    </div>
  );
}

/** From the width on at which so many columns stand beside each other. */
const spans = {
  1: "",
  2: "@min-[23rem]/mega-menu:col-span-2",
  3: "@min-[23rem]/mega-menu:col-span-2 @min-[35rem]/mega-menu:col-span-3",
};
type Span = keyof typeof spans;

export interface MegaMenuColumnOwnProps {
  /** What its links have in common. */
  heading?: ReactNode | undefined;
  /** How many columns wide it is. Its links stand in as many. Default 1. */
  span?: 1 | 2 | 3 | undefined;
}
export type MegaMenuColumnProps = MegaMenuColumnOwnProps & PartProps<"div">;

const HeadingContext = createContext<string | undefined>(undefined);

/**
 * Links below each other, under a heading: `MegaMenuLink`s. A `MegaMenuHeading` between them begins
 * another list. Without links there is nothing, the heading neither.
 */
export const MegaMenuColumn = forwardRef<HTMLElement, MegaMenuColumnProps>(function MegaMenuColumn(
  { heading, span = 1, children, ...props },
  ref,
) {
  const { columns } = useContext(PanelContext);
  const width = Math.min(span, columns) as Span;
  const groups: { heading?: ReactNode; links: ReactNode[] }[] = [
    { heading: isThere(heading) && <MegaMenuHeading>{heading}</MegaMenuHeading>, links: [] },
  ];
  for (const child of flatten(children)) {
    if (isA(MegaMenuHeading, child)) groups.push({ heading: child, links: [] });
    else groups.at(-1)?.links.push(child);
  }
  const filled = groups.filter(({ links }) => links.length > 0);
  const column = usePart(
    "div",
    "mega-menu-column",
    cn("flex min-w-0 flex-col gap-5", spans[width]),
    {
      ...props,
      children: filled.map((group, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the groups have no name of their own
        <Group key={index} heading={group.heading} isWide={width > 1}>
          {group.links}
        </Group>
      )),
    },
    ref,
  );
  return filled.length > 0 ? column : null;
});

function Group({
  heading,
  isWide,
  children,
}: {
  heading: ReactNode;
  isWide: boolean;
  children: ReactNode[];
}) {
  const own = useId();
  const element = unwrapElement(heading);
  const id = isValidElement<{ id?: string }>(element) ? (element.props.id ?? own) : undefined;
  return (
    <div data-slot="mega-menu-group" className="min-w-0">
      <HeadingContext.Provider value={id}>{heading}</HeadingContext.Provider>
      <ul
        data-slot="mega-menu-list"
        aria-labelledby={id}
        // Down one column and then the next, as with the columns of the panel.
        className={cn("m-0 list-none p-0", isWide && "columns-[11rem] gap-4")}
      >
        {children.map((link, index) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: toArray gave each link its own key, inside
            key={index}
            data-slot="mega-menu-item"
            className="flex min-w-0 break-inside-avoid list-none not-first:mt-0.5"
          >
            {link}
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface MegaMenuHeadingOwnProps {
  /** Its level, when it isn't that of the panel. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
}
export type MegaMenuHeadingProps = MegaMenuHeadingOwnProps & PartProps<"h2">;

/** Names the links that follow it in a `MegaMenuColumn`, for more than one list in a column. */
export const MegaMenuHeading = forwardRef<HTMLElement, MegaMenuHeadingProps>(
  function MegaMenuHeading({ headingLevel, ...props }, ref) {
    const panel = useContext(PanelContext);
    return usePart(
      `h${headingLevel ?? panel.headingLevel}` as "h2",
      "mega-menu-heading",
      "m-0 px-2.5 pb-1.5 font-medium text-muted-foreground text-xs/5 wrap-break-word in-data-[slot=navigation-menu-more-item]:px-3 in-data-[slot=navigation-menu-more-item]:pb-0.5 in-data-[slot=navigation-menu-more-item]:font-normal",
      props,
      ref,
      { id: useContext(HeadingContext) },
    );
  },
);

export interface MegaMenuLinkOwnProps {
  /** What stands after its name in a Badge, such as "New". */
  badge?: ReactNode | undefined;
  /** For a page of another site: opens it in a new tab, and says so with an arrow and with words. Default false. */
  external?: boolean | undefined;
  /** The words for screen readers when it opens a new tab. Default "opens in a new tab". */
  newTabLabel?: string | undefined;
}
export type MegaMenuLinkProps = MegaMenuLinkOwnProps & NavigationMenuPanelLinkProps;

/** A link in a column. Pass `render` to use your router's link, and `href` beside it. */
export const MegaMenuLink = forwardRef<HTMLAnchorElement, MegaMenuLinkProps>(function MegaMenuLink(
  { title, badge, external = false, newTabLabel = "opens in a new tab", className, ...props },
  ref,
) {
  return (
    <NavigationMenuPanelLink
      ref={ref}
      data-external={external ? "" : undefined}
      title={
        <>
          {title}
          {isThere(badge) && (
            <>
              {" "}
              <Badge variant="secondary" className="-my-1 ms-1 align-[0.1em]">
                <bdi>{badge}</bdi>
              </Badge>
            </>
          )}
          {external && (
            <>
              <ArrowUpRightIcon
                aria-hidden="true"
                data-slot="mega-menu-external"
                className="ms-1 inline size-3.5 text-muted-foreground rtl:-scale-x-100"
              />
              {/* A space that no browser drops at the start of a box, so that the words don't run together. */}
              <span data-slot="mega-menu-note" className="sr-only">{`\u00a0(${newTabLabel})`}</span>
            </>
          )}
        </>
      }
      {...(external && { target: "_blank", rel: "noopener" })}
      className={mergeClassName("py-2", className)}
      {...props}
    />
  );
});

export interface MegaMenuFeatureOwnProps {
  /** A picture above the text, for the eye only. It is cut to fill its place. Give it `loading="lazy"`. */
  image?: ReactNode | undefined;
  /** How many columns wide it is. Default 1. */
  span?: 1 | 2 | 3 | undefined;
}
export type MegaMenuFeatureProps = MegaMenuFeatureOwnProps &
  Omit<NavigationMenuPanelLinkProps, "icon">;

/** One link that stands out, as a card with a picture, a title and some words. */
export const MegaMenuFeature = forwardRef<HTMLAnchorElement, MegaMenuFeatureProps>(
  function MegaMenuFeature({ image, span = 1, className, ...props }, ref) {
    const { columns } = useContext(PanelContext);
    return (
      <div
        data-slot="mega-menu-feature"
        className={cn(
          "relative isolate flex min-w-0 flex-col overflow-hidden rounded-lg bg-muted/60 transition-colors duration-150 has-[a:hover]:bg-muted motion-reduce:transition-none forced-colors:border",
          // A light in the corner where the text ends.
          "before:pointer-events-none before:absolute before:inset-0 before:-z-1 before:bg-[radial-gradient(70%_70%_at_100%_100%,color-mix(in_oklab,var(--glow-1,var(--primary))_18%,transparent),transparent)] rtl:before:-scale-x-100 forced-colors:before:hidden in-data-[slot=navigation-menu-more-item]:before:hidden",
          underMore.plain,
          spans[Math.min(span, columns) as Span],
        )}
      >
        {isThere(image) && (
          <div
            aria-hidden="true"
            data-slot="mega-menu-picture"
            className={cn(
              "relative aspect-video max-h-56 w-full grow overflow-hidden bg-muted *:absolute *:inset-0 *:size-full *:object-cover",
              underMore.hidden,
            )}
          >
            {image}
          </div>
        )}
        <NavigationMenuPanelLink
          ref={ref}
          className={mergeClassName(
            [
              // The whole card can be pressed, and wears the ring.
              "static rounded-[inherit] p-4 hover:bg-transparent pointer-coarse:p-4",
              "after:absolute after:inset-0 after:rounded-lg focus-visible:ring-0 focus-visible:after:ring-(length:--glowyx-ring-width,3px) focus-visible:after:ring-inset focus-visible:after:ring-ring",
              "in-data-[slot=navigation-menu-more-item]:relative in-data-[slot=navigation-menu-more-item]:px-3 in-data-[slot=navigation-menu-more-item]:py-2",
            ],
            className,
          )}
          {...props}
        />
      </div>
    );
  },
);

export type MegaMenuFooterProps = PartProps<"div">;

/** The last row of a panel, from edge to edge: "See all", a phone number, a link to the shops. */
export const MegaMenuFooter = forwardRef<HTMLElement, MegaMenuFooterProps>(function MegaMenuFooter(
  { children, ...props },
  ref,
) {
  const { across } = useContext(PanelContext);
  const row = "flex flex-wrap items-center gap-x-6 gap-y-2";
  return usePart(
    "div",
    "mega-menu-footer",
    cn(
      "border-border border-t bg-muted/60 text-sm",
      // A link as in the columns is as wide as its words here, and they stand below the others.
      "[&_[data-slot=navigation-menu-panel-link]]:-ms-2.5 [&_[data-slot=navigation-menu-panel-link]]:w-auto",
      across ? "py-3" : [row, "px-6.5 py-3"],
      underMore.plain,
      "in-data-[slot=navigation-menu-more-item]:px-3 in-data-[slot=navigation-menu-more-item]:py-2",
    ),
    {
      ...props,
      children: across ? (
        <Container
          size={across}
          className={cn(row, "in-data-[slot=navigation-menu-more-item]:px-0")}
        >
          {children}
        </Container>
      ) : (
        children
      ),
    },
    ref,
  );
});

export interface MegaMenuTabsItem {
  /** Its name, for `defaultValue` and `value`. */
  value: string;
  /** What its button says. */
  label: ReactNode;
  /** What it shows: `MegaMenuColumn`s and a `MegaMenuFeature`. */
  content: ReactNode;
}

export interface MegaMenuTabsOwnProps {
  /** The sections, from the top down. One without content isn't there. */
  items: readonly MegaMenuTabsItem[];
  /** The value of the section that is open, when you hold that state yourself. */
  value?: string | undefined;
  /** The value of the section that is open at first. Default: the first one. */
  defaultValue?: string | undefined;
  /** Called when another section opens. */
  onValueChange?: ((value: string) => void) | undefined;
}
export type MegaMenuTabsProps = MegaMenuTabsOwnProps &
  Omit<PartProps<"ul">, keyof MegaMenuTabsOwnProps | "children">;

/** How long the mouse rests on a section before it opens, in ms. */
const REST = 120;

/**
 * Sections in a list at the start, each with its links beside it, for a shop with very many. One is
 * always open. In a narrow panel the links stand below their section.
 */
export const MegaMenuTabs = forwardRef<HTMLElement, MegaMenuTabsProps>(function MegaMenuTabs(
  { items, value: valueProp, defaultValue, onValueChange, ...props },
  ref,
) {
  const panel = useContext(PanelContext);
  // The list takes the place of a column.
  const inside = useMemo<Panel>(
    () => ({ ...panel, columns: Math.max(1, panel.columns - 1) as Columns }),
    [panel],
  );
  const id = useId();
  const [own, setOwn] = useState(defaultValue);
  const sections = items.filter(({ content }) => isThere(content));
  const asked = valueProp ?? own;
  const open = (sections.find(({ value }) => value === asked) ?? sections[0])?.value;

  const rest = useRef<ReturnType<typeof setTimeout>>(undefined);
  const last = useRef({ value: "", x: 0 });
  const show = useStableCallback((value: string) => {
    clearTimeout(rest.current);
    if (value === open) return;
    setOwn(value);
    onValueChange?.(value);
  });
  useEffect(() => () => clearTimeout(rest.current), []);

  // A section that closes with the focus in it would drop it. Its button takes it, without a scroll.
  const measure = useRef<HTMLDivElement>(null);
  useIsomorphicLayoutEffect(() => {
    const section = measure.current?.querySelector(
      "[data-slot=mega-menu-section][hidden]:focus-within",
    );
    const button = section?.parentElement?.querySelector<HTMLElement>(
      "[data-slot=mega-menu-trigger]",
    );
    button?.focus({ preventScroll: true });
  }, [open]);
  const onPointerMove = (event: PointerEvent<HTMLElement>, value: string) => {
    const { currentTarget: button, clientX: x } = event;
    const before = last.current;
    last.current = { value, x };
    // Where the links are below, they would push the next section away from under the mouse.
    const list = getComputedStyle(button.closest("ul") ?? button);
    if (event.pointerType !== "mouse" || value === open || list.display !== "grid") return;
    // On its way to the links the mouse goes over other sections. They wait until it stands still.
    const isOnItsWay = list.direction === "rtl" ? x < before.x : x > before.x;
    if (value === before.value && !isOnItsWay) return;
    clearTimeout(rest.current);
    rest.current = setTimeout(show, REST, value);
  };

  const list = usePart(
    "ul",
    "mega-menu-tabs",
    "m-0 list-none p-0 @min-[36rem]/mega-menu-tabs:grid @min-[36rem]/mega-menu-tabs:grid-cols-[13rem_minmax(0,1fr)]",
    {
      ...props,
      // The links are as high as they are, and what that is more than the list is below its last one.
      style: { gridTemplateRows: `repeat(${sections.length}, auto) 1fr`, ...props.style },
      children: sections.map(({ value, label, content }, index) => {
        const isOpen = value === open;
        const name = `${id}-${index}`;
        return (
          <li
            key={value}
            data-slot="mega-menu-tab"
            className="list-none @min-[36rem]/mega-menu-tabs:contents"
          >
            <BaseNavigationMenu.Link
              // The arrow keys go to it as they do to the links.
              render={
                <button
                  type="button"
                  id={name}
                  aria-expanded={isOpen}
                  aria-controls={`${name}-links`}
                />
              }
              data-slot="mega-menu-trigger"
              className={cn(
                navItemClasses({ variant: "soft", size: "md" }),
                "m-0 appearance-none border-0 bg-transparent px-2.5 font-medium text-foreground aria-expanded:bg-muted forced-colors:aria-expanded:outline-1 forced-colors:aria-expanded:-outline-offset-1",
                "@min-[36rem]/mega-menu-tabs:col-start-1 @min-[36rem]/mega-menu-tabs:mb-0.5",
              )}
              onPointerMove={(event) => onPointerMove(event, value)}
              onPointerLeave={() => {
                clearTimeout(rest.current);
                last.current.value = "";
              }}
              onClick={() => show(value)}
            >
              <span data-slot="mega-menu-tab-label" className="min-w-0 grow">
                {label}
              </span>
              <ChevronRightIcon
                aria-hidden="true"
                data-slot="mega-menu-arrow"
                className="size-4 text-muted-foreground transition-[rotate] duration-150 motion-reduce:transition-none rtl:-scale-x-100 @max-[36rem]/mega-menu-tabs:[[aria-expanded=true]>&]:rotate-90"
              />
            </BaseNavigationMenu.Link>
            {/* biome-ignore lint/a11y/useSemanticElements: a fieldset is for the fields of a form */}
            <div
              role="group"
              id={`${name}-links`}
              aria-labelledby={name}
              hidden={!isOpen}
              data-slot="mega-menu-section"
              style={{ gridRow: `1 / span ${sections.length + 1}` }}
              className="min-w-0 pt-2 pb-4 @min-[36rem]/mega-menu-tabs:col-start-2 @min-[36rem]/mega-menu-tabs:ms-4 @min-[36rem]/mega-menu-tabs:border-border @min-[36rem]/mega-menu-tabs:border-s @min-[36rem]/mega-menu-tabs:py-0 @min-[36rem]/mega-menu-tabs:ps-4"
            >
              <PanelContext.Provider value={inside}>
                <Grid>{content}</Grid>
              </PanelContext.Provider>
            </div>
          </li>
        );
      }),
    },
    ref,
  );
  if (sections.length === 0) return null;
  return (
    <div
      ref={measure}
      data-slot="mega-menu-tabs-measure"
      className="@container/mega-menu-tabs col-span-full min-w-0"
    >
      {list}
    </div>
  );
});
