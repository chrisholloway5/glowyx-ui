"use client";

import { cn } from "cn";
import { EllipsisIcon } from "lucide-react";
import {
  Children,
  createContext,
  type ForwardedRef,
  Fragment,
  forwardRef,
  isValidElement,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAttach } from "../../hooks/use-attach.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { observeSize } from "../../lib/observe-size.js";
import { Button, type ButtonOwnProps, buttonVariants } from "./button.js";
import { Menu, MenuContent, MenuItem, MenuLinkItem, MenuTrigger } from "./menu.js";
import { Skeleton } from "./skeleton.js";

export interface PageHeaderOwnProps {
  /** `sm` for a section of a page, `md` for a page, `lg` for the first page of an area. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** `line` draws a hairline below, `band` a surface with padding. Default `"plain"`. */
  variant?: "plain" | "line" | "band" | undefined;
  /** Default `"start"`. */
  align?: "start" | "center" | undefined;
  /**
   * Keeps a small bar with the title and the actions at the top once the title has scrolled away, and
   * the `PageHeaderNav` below it. The header has to stand beside the page's content, in one element
   * with it: the bar leaves with the end of that element. Default `false`.
   */
  condense?: boolean | undefined;
}
export type PageHeaderProps = PageHeaderOwnProps & PartProps<"header">;

interface Header {
  size: "sm" | "md" | "lg";
  /** The title's words while the small bar shows, else `null`. */
  bar: string | null;
}
const HeaderContext = createContext<Header>({ size: "md", bar: null });

const slot = (name: string) => `[data-slot=page-header-${name}]`;

/** The height of the bar in rem. The classes below write it out. */
const BAR = 3.5;

/** The box in which the header scrolls. `null` is the page. */
function scrollerOf(element: Element): Element | null {
  const { body, documentElement } = element.ownerDocument;
  for (let box = element.parentElement; box; box = box.parentElement) {
    if (box === body || box === documentElement) return null;
    if (/auto|scroll|hidden/.test(getComputedStyle(box).overflowY)) return box;
  }
  return null;
}

/**
 * The words for the small bar, or `null` while the title is in sight.
 *
 * The header itself is sticky, so far above the edge that only its last strip stays in view, and in
 * that strip the actions and the words stand. So there is one of each button, the browser does the
 * scrolling, and it works in a box that scrolls as on a page.
 */
function useBar(root: { current: HTMLElement | null }, condense: boolean): string | null {
  const [bar, setBar] = useState<string | null>(null);
  const update = useRef<(() => void) | null>(null);

  const attach = useCallback(
    (header: HTMLElement) => {
      if (!condense) return;
      const view = header.ownerDocument.defaultView;
      if (!view) return;
      const scroller = scrollerOf(header);
      let shows = false;
      const navHeight = () => header.querySelector<HTMLElement>(slot("nav"))?.offsetHeight ?? 0;
      const write = (name: string, px: number) =>
        header.style.setProperty(`--glowyx-page-header-${name}`, `${px}px`);

      const follow = () => {
        const title = header.querySelector<HTMLElement>(slot("title"));
        const edge = scroller ? scroller.getBoundingClientRect().top + scroller.clientTop : 0;
        const top = Number.parseFloat(getComputedStyle(header).top);
        const box = header.getBoundingClientRect();
        const strip =
          BAR * Number.parseFloat(getComputedStyle(header.ownerDocument.documentElement).fontSize) +
          navHeight();
        // Half a pixel for how browsers round. A header no higher than the bar is never cut off.
        const isStuck = box.top - edge <= top + 0.5;
        const isCut =
          !!title && title.getBoundingClientRect().top < edge + top + box.height - strip - 0.5;
        const next = isStuck && isCut;
        if (next && !shows) {
          // The actions leave their place for the bar, and nothing may move by that.
          const actions = header.querySelector<HTMLElement>(slot("actions"));
          write("actions-width", actions?.offsetWidth ?? 0);
          write("actions-height", actions?.offsetHeight ?? 0);
        }
        shows = next;
        setBar(next ? (title?.textContent ?? "") : null);
      };
      const measure = () => {
        write("height", header.getBoundingClientRect().height);
        write("nav-height", navHeight());
        follow();
      };
      update.current = follow;
      measure();

      /** Scrolls what the keyboard has reached out from under the bar. */
      const uncover = ({ target }: Event) => {
        if (!shows || !(target instanceof HTMLElement) || header.contains(target)) return;
        if (!header.parentElement?.contains(target) || !target.matches(":focus-visible")) return;
        // After the browser has scrolled to it by itself.
        view.requestAnimationFrame(() => {
          const [over, at] = [header.getBoundingClientRect(), target.getBoundingClientRect()];
          if (at.top >= over.bottom || at.height > view.innerHeight / 2) return;
          (scroller ?? view).scrollBy({ top: at.top - over.bottom - 16, behavior: "instant" });
        });
      };
      const moves = scroller ?? header.ownerDocument;
      const stop = observeSize(header, measure);
      moves.addEventListener("scroll", follow, { passive: true });
      moves.addEventListener("focusin", uncover);
      return () => {
        stop();
        moves.removeEventListener("scroll", follow);
        moves.removeEventListener("focusin", uncover);
        update.current = null;
        setBar(null);
      };
    },
    [condense],
  );
  useAttach(root, attach);
  // The title may have other words now.
  useEffect(() => update.current?.());
  return bar;
}

/*
 * The grid. Rows have no gap of their own, so a part that is left out leaves none: each part brings its
 * own margin. The row before the last takes what the actions are higher than the text beside them.
 */
const areas = {
  start: [
    "grid-cols-[auto_minmax(0,1fr)] [grid-template-areas:'top_top'_'media_title'_'media_text'_'media_meta'_'actions_actions'_'nav_nav']",
    "@min-[40rem]/page-header:grid-cols-[auto_minmax(0,1fr)_auto] @min-[40rem]/page-header:grid-rows-[auto_auto_auto_auto_1fr_auto] @min-[40rem]/page-header:[grid-template-areas:'top_top_top'_'media_title_actions'_'media_text_actions'_'media_meta_actions'_'media_._actions'_'nav_nav_nav']",
  ].join(" "),
  center:
    "grid-cols-[minmax(0,1fr)] justify-items-center text-center [grid-template-areas:'top'_'media'_'title'_'text'_'meta'_'actions'_'nav']",
};

const surfaces = {
  plain: "",
  // With links along the edge there would be two lines, theirs and this one, so they share it.
  line: "border-border border-b pb-5 has-[[data-slot=page-header-nav]]:pb-0",
  band: [
    "rounded-md bg-muted px-4 py-5 @min-[40rem]:px-6 has-[[data-slot=page-header-nav]]:pb-0 forced-colors:border",
    // Light from the corner, which --glow-dark turns on in dark mode only.
    "bg-[radial-gradient(28rem_14rem_at_top_left,color-mix(in_oklab,var(--glow-1,transparent)_calc(var(--glow-dark,0)*16%),transparent),transparent)]",
    "rtl:bg-[radial-gradient(28rem_14rem_at_top_right,color-mix(in_oklab,var(--glow-1,transparent)_calc(var(--glow-dark,0)*16%),transparent),transparent)]",
  ].join(" "),
};

/**
 * The top of a page or of a section: a `PageHeaderTitle`, and what of the other parts it needs. Write
 * them in the order in which they are read: top, media, title, description, meta, actions, nav.
 */
export const PageHeader = forwardRef<HTMLElement, PageHeaderProps>(function PageHeader(
  { size = "md", variant = "plain", align = "start", condense = false, children, ...props },
  forwardedRef,
) {
  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs<HTMLElement>(root, forwardedRef);
  const bar = useBar(root, condense);
  const header = useMemo<Header>(() => ({ size, bar }), [size, bar]);
  return usePart(
    "header",
    "page-header",
    cn(
      "group/page-header w-full min-w-0 @container/page-header",
      !condense && "relative",
      condense && [
        "sticky z-20 min-h-[calc(3.5rem+var(--glowyx-page-header-nav-height,0px))]",
        // Until it is measured it scrolls away as a whole.
        "top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+3.5rem+var(--glowyx-page-header-nav-height,0px)-var(--glowyx-page-header-height,200vh))]",
      ],
    ),
    {
      ...props,
      children: (
        <HeaderContext.Provider value={header}>
          <div
            data-slot="page-header-inner"
            className={cn("grid", areas[align], surfaces[variant])}
          >
            {children}
          </div>
          {bar !== null && (
            <div
              aria-hidden="true"
              data-slot="page-header-bar"
              className={cn(
                "absolute inset-x-0 bottom-0 flex h-[calc(3.5rem+var(--glowyx-page-header-nav-height,0px))] flex-col border-border border-b",
                variant === "band"
                  ? "bg-muted px-4 @min-[40rem]/page-header:px-6"
                  : "bg-background",
              )}
            >
              {/* With actions, the words stand in their row and know how much room is left. */}
              <BarTitle className="flex h-14 items-center group-has-[[data-slot=page-header-actions]]/page-header:hidden">
                {bar}
              </BarTitle>
            </div>
          )}
        </HeaderContext.Provider>
      ),
    },
    ref,
    {
      "data-size": size,
      "data-variant": variant,
      "data-align": align,
      "data-condensed": bar === null ? undefined : "",
    },
  );
});

/** The title's words in the small bar, for the eye only: the heading has said them. */
function BarTitle({ className, children }: { className: string; children: string }) {
  return (
    <span
      aria-hidden="true"
      data-slot="page-header-bar-title"
      className={cn(
        "min-w-0 font-semibold text-base tracking-tight transition-opacity duration-150 starting:opacity-0 motion-reduce:transition-none",
        className,
      )}
    >
      <span data-slot="page-header-bar-text" className="truncate">
        {children}
      </span>
    </span>
  );
}

export type PageHeaderTopProps = PartProps<"div">;

/** The line above the title: `Breadcrumbs`, or a link back. */
export const PageHeaderTop = forwardRef<HTMLElement, PageHeaderTopProps>(
  function PageHeaderTop(props, ref) {
    return usePart(
      "div",
      "page-header-top",
      "mb-2 min-w-0 max-w-full text-muted-foreground text-sm [grid-area:top]",
      props,
      ref,
    );
  },
);

export interface PageHeaderMediaOwnProps {
  /** What the picture shows, when it says something that the title doesn't. Default: hidden from screen readers. */
  label?: string | undefined;
}
export type PageHeaderMediaProps = PageHeaderMediaOwnProps & PartProps<"div">;

/** An icon, an avatar or a small picture before the title. */
export const PageHeaderMedia = forwardRef<HTMLElement, PageHeaderMediaProps>(
  function PageHeaderMedia({ label, ...props }, ref) {
    return usePart(
      "div",
      "page-header-media",
      "me-4 shrink-0 self-start [grid-area:media] group-data-[align=center]/page-header:me-0 group-data-[align=center]/page-header:mb-4 group-data-[align=center]/page-header:justify-self-center",
      props,
      ref,
      label ? { role: "img", "aria-label": label } : { "aria-hidden": "true" },
    );
  },
);

/** One line of the title is as high as a button of its size, so that both stand level. */
const titles = {
  sm: "text-lg/7 @min-[40rem]/page-header:group-has-[[data-slot=page-header-actions]]/page-header:py-0.5",
  md: "text-2xl/8 @min-[40rem]/page-header:group-has-[[data-slot=page-header-actions]]/page-header:py-1",
  lg: "text-3xl/9 @min-[40rem]/page-header:text-4xl/11",
};

export interface PageHeaderTitleOwnProps {
  /** Which heading it is: 1 for the page, 2 or more for a section in it. Default 1. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6 | undefined;
  /** Draws a grey line of the title's height while its words are on the way. Default `false`. */
  loading?: boolean | undefined;
  /** What a screen reader reads meanwhile. Default `"Loading"`. */
  loadingLabel?: string | undefined;
}
export type PageHeaderTitleProps = PageHeaderTitleOwnProps & PartProps<"h1">;

/** The name of the page. It is a heading, and there is one. */
export const PageHeaderTitle = forwardRef<HTMLElement, PageHeaderTitleProps>(
  function PageHeaderTitle(
    { headingLevel = 1, loading = false, loadingLabel = "Loading", children, ...props },
    ref,
  ) {
    const { size } = useContext(HeaderContext);
    return usePart(
      `h${headingLevel}` as "h1",
      "page-header-title",
      cn(
        "relative min-w-0 max-w-full text-balance wrap-anywhere font-semibold text-foreground tracking-tight [grid-area:title]",
        titles[size],
        loading && "w-full",
      ),
      {
        ...props,
        children: loading ? (
          <>
            <span data-slot="page-header-title-label" className="sr-only">
              {loadingLabel}
            </span>
            <Skeleton
              render={<span />}
              // Darker than Skeleton's own grey, which can't be seen on a band.
              className="my-[calc((1lh-0.8em)/2)] block h-[0.8em] w-[min(10em,100%)] bg-foreground/10 group-data-[align=center]/page-header:mx-auto"
            />
          </>
        ) : (
          children
        ),
      },
      ref,
      { "aria-busy": loading || undefined },
    );
  },
);

export type PageHeaderDescriptionProps = PartProps<"p">;

/** A sentence about the page. */
export const PageHeaderDescription = forwardRef<HTMLElement, PageHeaderDescriptionProps>(
  function PageHeaderDescription(props, ref) {
    const { size } = useContext(HeaderContext);
    return usePart(
      "p",
      "page-header-description",
      cn(
        "min-w-0 max-w-[60ch] text-pretty wrap-anywhere text-muted-foreground [grid-area:text]",
        size === "lg" ? "mt-2 text-base" : "mt-1 text-sm",
      ),
      props,
      ref,
    );
  },
);

export type PageHeaderMetaProps = PartProps<"div">;

/** Small facts about the thing the page shows: badges, dates, who it belongs to. */
export const PageHeaderMeta = forwardRef<HTMLElement, PageHeaderMetaProps>(
  function PageHeaderMeta(props, ref) {
    return usePart(
      "div",
      "page-header-meta",
      "mt-3 flex min-w-0 max-w-full flex-wrap items-center gap-x-3 gap-y-2 wrap-anywhere text-muted-foreground text-sm [grid-area:meta] group-data-[align=center]/page-header:justify-center",
      props,
      ref,
    );
  },
);

/** Where an action is: a button in the row, or an entry of the menu. */
interface Place {
  as: "button" | "entry";
  position: number;
  /** For an entry: presses the button that it stands for. */
  press: (entry: HTMLElement) => void;
}
const PlaceContext = createContext<Place | null>(null);

/** The children, out of their fragments. In each of those the keys begin anew, so theirs goes before. */
function flatten(children: ReactNode, around = ""): { key: string; child: ReactNode }[] {
  return Children.toArray(children).flatMap((child, at) => {
    const key = `${around}${isValidElement(child) ? child.key : at}`;
    return isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
      ? flatten(child.props.children, key)
      : [{ key, child }];
  });
}

/*
 * Which actions give way is a matter of CSS: a server doesn't know the width, and nothing may jump when
 * a script starts. The one with the focus stays, or the focus would be lost with it.
 */
const folds = [
  // Two beside the main one.
  "[&>[data-action=other]~[data-action=other]~[data-action=other]:not(:focus)]:hidden",
  "has-[>[data-action=other]~[data-action=other]~[data-action=other]]:[&>[data-slot=page-header-more]]:inline-flex",
  // In a narrow header one, and with more than that none.
  "@max-[40rem]/page-header:has-[>[data-action=main]]:has-[>[data-action=other]~[data-action=other]]:[&>[data-action=other]:not(:focus)]:hidden",
  "@max-[40rem]/page-header:has-[>[data-action=main]]:has-[>[data-action=other]~[data-action=other]]:[&>[data-slot=page-header-more]]:inline-flex",
].join(" ");

/** In a narrow bar the words need the room: only one action stays. */
const barFolds = [
  "@max-[40rem]/page-header:has-[>[data-action=main]]:[&>[data-action=other]:not(:focus)]:hidden",
  "@max-[40rem]/page-header:has-[>[data-action=main]]:has-[>[data-action=other]]:[&>[data-slot=page-header-more]]:inline-flex",
  "@max-[40rem]/page-header:[&>[data-action=other]~[data-action=other]:not(:focus)]:hidden",
  "@max-[40rem]/page-header:has-[>[data-action=other]~[data-action=other]]:[&>[data-slot=page-header-more]]:inline-flex",
].join(" ");

/** Whether an action has no room and is in the menu instead. */
const isGone = (action: HTMLElement) => getComputedStyle(action).display === "none";

export interface PageHeaderActionsOwnProps {
  /**
   * What happens to more actions than there is room for: `wrap` gives them another line, `menu` keeps
   * the main one and up to two more, and puts the others in a menu. The small bar of `condense` always
   * does the latter. Default `"wrap"`.
   */
  overflow?: "wrap" | "menu" | undefined;
  /** The name of the button that opens the menu. Default `"More actions"`. */
  moreLabel?: string | undefined;
}
export type PageHeaderActionsProps = PageHeaderActionsOwnProps & PartProps<"div">;

/**
 * What can be done here, as `PageHeaderAction`s. Anything else in it, such as a Split Button, always
 * keeps its place and never goes into the menu.
 */
export const PageHeaderActions = forwardRef<HTMLElement, PageHeaderActionsProps>(
  function PageHeaderActions(
    { overflow = "wrap", moreLabel = "More actions", children, ...props },
    ref,
  ) {
    const { size, bar } = useContext(HeaderContext);
    const row = useRef<HTMLDivElement>(null);
    const more = useRef<HTMLButtonElement>(null);
    /** The places of those without room, as found when the menu opens. */
    const [hidden, setHidden] = useState<readonly number[]>([]);
    const isBar = bar !== null;
    const mayFold = isBar || overflow === "menu";
    const all = flatten(children);
    const press = (entry: HTMLElement) => {
      // A component of the caller's may draw several actions, and all of them have its position.
      const same = (box: ParentNode | null) => [
        ...(box?.querySelectorAll<HTMLElement>(`[data-position="${entry.dataset.position}"]`) ??
          []),
      ];
      const button = same(row.current)[same(entry.closest("[role=menu]")).indexOf(entry)];
      if (!button) return;
      // A dialog that it opens gives the focus back to it, and out of sight it can't take it: the
      // focus would be lost. It goes to the button of the menu then.
      button.focus = (options) => {
        const target = isGone(button) ? more.current : button;
        if (target) HTMLElement.prototype.focus.call(target, options);
      };
      button.click();
    };
    const draw = (as: Place["as"], positions: readonly number[]) =>
      positions.map((position) => {
        const part = all[position];
        return (
          part && (
            <PlaceContext.Provider key={part.key} value={{ as, position, press }}>
              {part.child}
            </PlaceContext.Provider>
          )
        );
      });
    const findHidden = (open: boolean) => {
      if (!open || !row.current) return;
      const actions = [...row.current.querySelectorAll<HTMLElement>("[data-action]")];
      const gone = actions.filter(isGone);
      setHidden([...new Set(gone.map((action) => Number(action.dataset.position)))]);
    };
    const small = size === "sm";
    return usePart(
      "div",
      "page-header-actions",
      cn(
        "min-w-0 max-w-full [grid-area:actions] @max-[40rem]/page-header:mt-4",
        "group-data-[align=center]/page-header:mt-5",
        "group-data-[align=start]/page-header:@min-[40rem]/page-header:ms-6 group-data-[align=start]/page-header:@min-[40rem]/page-header:max-w-[60cqi]",
        isBar &&
          "min-h-(--glowyx-page-header-actions-height) min-w-(--glowyx-page-header-actions-width)",
      ),
      {
        ...props,
        children: (
          <div
            ref={row}
            data-slot="page-header-actions-row"
            className={cn(
              "flex items-center gap-2",
              isBar
                ? "absolute inset-x-0 bottom-(--glowyx-page-header-nav-height) z-1 h-14 justify-end group-data-[variant=band]/page-header:px-4 group-data-[variant=band]/page-header:@min-[40rem]/page-header:px-6"
                : [
                    "@max-[40rem]/page-header:[&>[data-action=main]]:flex-auto",
                    "group-data-[align=center]/page-header:justify-center group-data-[align=start]/page-header:@min-[40rem]/page-header:justify-end",
                    overflow === "wrap" && "flex-wrap",
                    // With text at 200% a button's words are wider than a phone.
                    "@max-[12rem]/page-header:[&>[data-action]]:h-auto @max-[12rem]/page-header:[&>[data-action]]:min-h-8 @max-[12rem]/page-header:[&>[data-action]]:max-w-full @max-[12rem]/page-header:[&>[data-action]]:whitespace-normal @max-[12rem]/page-header:[&>[data-action]]:py-1.5",
                  ],
              mayFold && folds,
              isBar && barFolds,
            )}
          >
            {isBar && <BarTitle className="flex flex-1">{bar}</BarTitle>}
            {draw(
              "button",
              all.map((_, position) => position),
            )}
            {mayFold && (
              <Menu onOpenChange={findHidden}>
                <MenuTrigger
                  ref={more}
                  data-slot="page-header-more"
                  aria-label={moreLabel}
                  className={cn(
                    buttonVariants({ variant: "outline", size: small ? "icon-sm" : "icon" }),
                    "hidden",
                  )}
                >
                  <EllipsisIcon aria-hidden="true" />
                </MenuTrigger>
                <MenuContent align="end">{draw("entry", hidden)}</MenuContent>
              </Menu>
            )}
          </div>
        ),
      },
      ref,
    );
  },
);

export interface PageHeaderActionOwnProps extends ButtonOwnProps {
  /** The one that most people come for. It never goes into the menu. Mark one. Default `false`. */
  main?: boolean | undefined;
  /** Stands before the words, hidden from screen readers. */
  icon?: ReactNode | undefined;
  /** Makes it a link that looks like a button. Pass `render` too, to use your router's link. */
  href?: string | undefined;
}
export type PageHeaderActionProps = PageHeaderActionOwnProps & PartProps<"button">;

/**
 * One action: a Button, or a link with `href`. Without room it is an entry of the menu. The main one
 * is filled and the others have an outline, unless you give a `variant`.
 */
export const PageHeaderAction = forwardRef<HTMLElement, PageHeaderActionProps>(
  function PageHeaderAction(
    {
      main = false,
      icon,
      href,
      variant = main ? "default" : "outline",
      size,
      loading = false,
      disabled = false,
      render,
      className,
      children,
      ...props
    },
    ref,
  ) {
    const header = useContext(HeaderContext);
    const place = useContext(PlaceContext);
    const mark = icon != null && icon !== false && (
      <span aria-hidden="true" data-slot="page-header-action-icon" className="contents">
        {icon}
      </span>
    );
    const ours = size ?? (header.size === "sm" ? "sm" : "md");
    const isLink = href !== undefined && !disabled;

    if (place?.as === "entry") {
      // The button is still in the page, out of sight, and the id is its.
      // eslint-disable-next-line -- it is only kept out of the rest
      const { id: _id, type: _type, form: _form, ...rest } = props;
      return isLink ? (
        <MenuLinkItem
          {...(rest as object)}
          data-position={place.position}
          href={href}
          {...(render ? { render: render as MenuLinkRender } : {})}
        >
          {mark}
          {children}
        </MenuLinkItem>
      ) : (
        <MenuItem
          aria-label={props["aria-label"]}
          data-position={place.position}
          // The button itself is pressed: it may submit a form, or open a dialog that stands around it.
          onClick={(event) => place.press(event.currentTarget)}
          disabled={disabled || loading}
          variant={variant === "destructive" ? "destructive" : "default"}
        >
          {mark}
          {children}
        </MenuItem>
      );
    }
    const own = {
      "data-slot": "page-header-action",
      "data-action": main ? "main" : "other",
      "data-position": place?.position,
    };
    if (isLink) {
      return (
        <ActionLink
          {...(props as PartProps<"a">)}
          {...own}
          href={href}
          {...(render ? { render: render as NonNullable<PartProps<"a">["render"]> } : {})}
          className={cn(buttonVariants({ variant, size: ours }), className)}
          ref={ref}
        >
          {mark}
          {children}
        </ActionLink>
      );
    }
    return (
      <Button
        {...props}
        {...own}
        {...(render && href === undefined
          ? { render: render as NonNullable<Parameters<typeof Button>[0]["render"]> }
          : {})}
        ref={ref}
        variant={variant}
        size={ours}
        loading={loading}
        disabled={disabled}
        className={className}
      >
        {mark}
        {children}
      </Button>
    );
  },
);

type MenuLinkRender = NonNullable<Parameters<typeof MenuLinkItem>[0]["render"]>;

const ActionLink = forwardRef<HTMLElement, PartProps<"a">>(function ActionLink(props, ref) {
  return usePart("a", "page-header-action", "", props, ref as ForwardedRef<HTMLElement>);
});

export type PageHeaderNavProps = PartProps<"div">;

/** A `TabNav` or the list of `Tabs`, flush with the lower edge. It stays in view under the small bar. */
export const PageHeaderNav = forwardRef<HTMLElement, PageHeaderNavProps>(
  function PageHeaderNav(props, ref) {
    return usePart(
      "div",
      "page-header-nav",
      "relative z-1 mt-4 w-full min-w-0 [grid-area:nav] group-data-[variant=line]/page-header:-mb-px group-data-[align=center]/page-header:flex group-data-[align=center]/page-header:justify-center",
      props,
      ref,
    );
  },
);
