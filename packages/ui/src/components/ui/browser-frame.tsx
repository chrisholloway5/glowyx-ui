"use client";

import { cn } from "cn";
import { MinusIcon, SquareIcon, XIcon } from "lucide-react";
import {
  type CSSProperties,
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
  useMemo,
  useRef,
  useState,
  version,
} from "react";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { observeSize } from "../../lib/observe-size.js";
import { runsScript } from "../../lib/script-address.js";
import { ScrollBox } from "./scroll-box.js";

/** One tab of the bar. */
export interface BrowserFrameTab {
  title: string;
  /** A small picture before the title. */
  icon?: ReactNode | undefined;
}

export interface BrowserFrameOwnProps {
  /**
   * What the bar shows: an address, tabs, the title of a desktop app's window, or no bar at all. With
   * tabs, an `address` stands in a second row. Default `"address"`.
   */
  bar?: "address" | "tabs" | "title" | "none" | undefined;
  /** The address, as text: nobody can type in it or follow it. When it is too long, its path is cut and never its host. */
  address?: string | undefined;
  /** The tabs, the first of which is the current one. Those without room are left out. */
  tabs?: readonly BrowserFrameTab[] | undefined;
  /** The title of the window, for `bar="title"`. */
  title?: string | undefined;
  /** Three dots, three signs for small, large and close, or nothing. Default `"dots"`. */
  controls?: "dots" | "symbols" | "none" | undefined;
  /** Where they stand. Default the start for dots, and the end for symbols. */
  controlsSide?: "start" | "end" | undefined;
  /** The page's own surface, a bar that is dark in both modes, or only lines. Default `"surface"`. */
  finish?: "surface" | "dark" | "outline" | undefined;
  /** The height of the bar: 32, 40 or 48px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Something real at the end of the bar, such as a Button that opens the page. It can be reached. */
  actions?: ReactNode | undefined;
  /** Lays the brand's light under it. Default `false`. */
  glow?: boolean | undefined;
  /**
   * What the picture shows, such as "The report page in a browser". Without it the window is
   * decoration, and screen readers pass it by.
   */
  label?: string | undefined;
  /**
   * Whether people can press and reach what is in the window. Without it the content is a picture of a
   * page: it takes no pointer and no focus. Default `false`.
   */
  interactive?: boolean | undefined;
}

export type BrowserFrameProps = BrowserFrameOwnProps &
  Omit<PartProps<"div">, keyof BrowserFrameOwnProps>;

const FrameContext = createContext<{ label?: string | undefined; interactive: boolean }>({
  interactive: false,
});

const barSizes = {
  sm: {
    row: "min-h-(--glowyx-browser-frame-bar-height,--spacing(8)) gap-2 px-2.5 text-[0.6875rem]",
    dots: "gap-1 [&>span]:size-2",
    signs: "gap-2.5 [&_svg]:size-3",
    pill: "h-5 px-2",
    tab: "h-6 px-2",
    besideTabs: "pt-2",
  },
  md: {
    row: "min-h-(--glowyx-browser-frame-bar-height,--spacing(10)) gap-3 px-3.5 text-xs",
    dots: "gap-1.5 [&>span]:size-2.5",
    signs: "gap-3 [&_svg]:size-3.5",
    pill: "h-6 px-3",
    tab: "h-8 px-3",
    besideTabs: "pt-2",
  },
  lg: {
    row: "min-h-(--glowyx-browser-frame-bar-height,--spacing(12)) gap-4 px-4 text-sm",
    dots: "gap-2 [&>span]:size-3",
    signs: "gap-4 [&_svg]:size-4",
    pill: "h-8 px-4",
    tab: "h-9 px-4",
    besideTabs: "pt-3",
  },
} as const;

/**
 * An address in the parts that give way one after the other: first the middle of the path, then its
 * end. The host stays whole, because it says whose page this is.
 */
function partsOf(address: string): { host: string; middle: string; last: string } {
  const plain = address.trim().replace(/^[a-z][a-z\d+.-]*:\/\//i, "");
  const at = plain.search(/[/?#]/);
  const host = at < 0 ? plain : plain.slice(0, at);
  const rest = at < 0 ? "" : plain.slice(at).replace(/^\/$/, "");
  const path = rest.search(/[?#]/);
  const cut = rest.lastIndexOf("/", path < 0 ? rest.length : path);
  return cut > 0
    ? { host, middle: rest.slice(0, cut), last: rest.slice(cut) }
    : { host, middle: "", last: rest };
}

function Address({ address, className }: { address: string; className: string }) {
  const { host, middle, last } = partsOf(address);
  return (
    <span
      data-slot="browser-frame-address"
      // An address is written from left to right in every language.
      dir="ltr"
      className={cn(
        // In less room than its host takes, the end of that stays: it is the part that can't be made up.
        "flex w-full min-w-0 items-center justify-center-safe overflow-hidden whitespace-nowrap rounded-full bg-background text-muted-foreground",
        className,
      )}
    >
      <span
        data-slot="browser-frame-host"
        // From right to left, so that the dots of a cut stand before its end.
        className="max-w-full shrink-0 overflow-hidden text-ellipsis text-foreground [direction:rtl]"
      >
        <span
          data-slot="browser-frame-host-text"
          className="[direction:ltr] [unicode-bidi:isolate]"
        >
          {host}
        </span>
      </span>
      {middle && (
        <span
          data-slot="browser-frame-path"
          className="min-w-0 shrink-[1000] overflow-hidden text-ellipsis"
        >
          {middle}
        </span>
      )}
      {last && (
        <span
          data-slot="browser-frame-page"
          className="min-w-0 shrink overflow-hidden text-ellipsis"
        >
          {last}
        </span>
      )}
    </span>
  );
}

/**
 * A page or an app in a plain window, with a BrowserFrameScreen in it. The bar is drawn: it belongs to
 * no maker, and nothing in it pretends to work.
 */
export const BrowserFrame = forwardRef<HTMLElement, BrowserFrameProps>(function BrowserFrame(
  {
    bar = "address",
    address,
    tabs = [],
    title,
    controls = "dots",
    controlsSide = controls === "symbols" ? "end" : "start",
    finish = "surface",
    size = "md",
    actions,
    glow = false,
    label,
    interactive = false,
    children,
    ...props
  },
  ref,
) {
  const context = useMemo(() => ({ label, interactive }), [label, interactive]);
  const sizes = barSizes[size];
  const isOutline = finish === "outline";

  const buttons =
    controls === "none" ? null : (
      <span
        aria-hidden="true"
        data-slot="browser-frame-controls"
        className={cn(
          "flex shrink-0 items-center text-muted-foreground",
          // Tabs stand on the lower edge of the bar, so their middle is lower than its own.
          bar === "tabs" && sizes.besideTabs,
          controls === "dots"
            ? [
                sizes.dots,
                "[&>span]:rounded-full forced-colors:[&>span]:border",
                isOutline
                  ? "[&>span]:border [&>span]:border-input"
                  : "[&>span]:bg-[color-mix(in_oklab,--theme(--color-foreground)_22%,transparent)]",
              ]
            : sizes.signs,
        )}
      >
        {controls === "dots" ? (
          <>
            <span data-slot="browser-frame-dot" />
            <span data-slot="browser-frame-dot" />
            <span data-slot="browser-frame-dot" />
          </>
        ) : (
          <>
            <MinusIcon />
            <SquareIcon />
            <XIcon />
          </>
        )}
      </span>
    );
  const pill = cn(sizes.pill, isOutline && "border border-border bg-transparent");
  const hasActions = actions != null && actions !== false;

  return usePart(
    "div",
    "browser-frame",
    cn(
      // A layer of its own, or Safari lets a moving video out of the round corners.
      "relative isolate flex w-full min-w-0 flex-col overflow-hidden rounded-(--glowyx-browser-frame-radius,--theme(--radius-xl)) border border-border bg-background text-foreground",
      !isOutline && "shadow-[shadow:var(--popup-shadow,0_12px_32px_oklch(0.18_0.02_265_/_0.2))]",
      glow &&
        "shadow-[0_1rem_4rem_-1rem_color-mix(in_oklab,var(--glow-1,--theme(--color-primary))_calc(45%_+_25%_*_var(--glow-dark,0)),transparent)]",
    ),
    {
      ...props,
      children: (
        <FrameContext.Provider value={context}>
          {bar !== "none" && (
            <div
              data-slot="browser-frame-bar"
              className={cn(
                "z-1 shrink-0 select-none border-border border-b text-foreground",
                // On the bar alone: the page in the window keeps its own mode.
                finish === "dark" && "dark",
                !isOutline && "bg-muted",
              )}
            >
              <div
                data-slot="browser-frame-row"
                className={cn(
                  "grid items-center",
                  // The sides are equally wide while there is room, so that the middle is the middle.
                  bar === "tabs"
                    ? "grid-cols-[auto_minmax(0,1fr)_auto]"
                    : "grid-cols-[minmax(max-content,1fr)_minmax(0,28rem)_minmax(max-content,1fr)]",
                  sizes.row,
                )}
              >
                <span data-slot="browser-frame-start" className="flex items-center empty:hidden">
                  {controlsSide === "start" && buttons}
                </span>
                <span
                  aria-hidden="true"
                  data-slot="browser-frame-middle"
                  className={cn(
                    "col-start-2 flex min-w-0 items-center justify-center",
                    bar === "tabs" && "self-end",
                  )}
                >
                  {bar === "address" && <Address address={address ?? ""} className={pill} />}
                  {bar === "title" && (
                    <span data-slot="browser-frame-title" className="truncate font-medium">
                      {title}
                    </span>
                  )}
                  {bar === "tabs" && (
                    <span
                      data-slot="browser-frame-tabs"
                      // One line high: a tab without room wraps into the next, which nobody sees.
                      className={cn("flex w-full flex-wrap overflow-hidden", sizes.tab, "px-0")}
                    >
                      {tabs.map((tab, index) => (
                        <span
                          // biome-ignore lint/suspicious/noArrayIndexKey: two tabs may have one title.
                          key={index}
                          data-slot="browser-frame-tab"
                          data-current={index === 0 ? "" : undefined}
                          className={cn(
                            "flex min-w-0 max-w-[min(100%,14rem)] items-center gap-1.5 [&_svg]:size-[1.1em] [&_svg]:shrink-0",
                            sizes.tab,
                            index > 0
                              ? "text-muted-foreground"
                              : [
                                  "rounded-t-lg bg-background font-medium",
                                  (isOutline || finish === "dark") &&
                                    "border border-border border-b-0",
                                  "forced-colors:border forced-colors:border-b-0",
                                ],
                          )}
                        >
                          {tab.icon}
                          <span data-slot="browser-frame-tab-title" className="truncate">
                            {tab.title}
                          </span>
                        </span>
                      ))}
                    </span>
                  )}
                </span>
                <span
                  data-slot="browser-frame-end"
                  className="col-start-3 flex items-center gap-[inherit] justify-self-end empty:hidden"
                >
                  {hasActions && (
                    <span data-slot="browser-frame-actions" className="flex items-center gap-1">
                      {actions}
                    </span>
                  )}
                  {controlsSide === "end" && buttons}
                </span>
              </div>
              {bar === "tabs" && address !== undefined && (
                <div
                  aria-hidden="true"
                  data-slot="browser-frame-second-row"
                  className={cn("flex items-center bg-background", sizes.row)}
                >
                  <Address
                    address={address}
                    className={cn(pill, "justify-start", !isOutline && "bg-muted")}
                  />
                </div>
              )}
            </div>
          )}
          {children}
        </FrameContext.Provider>
      ),
    },
    ref,
    {
      "data-bar": bar,
      "data-finish": finish,
      "data-size": size,
    },
  );
});

export interface BrowserFrameScreenOwnProps {
  /** Width divided by height of the part under the bar. Without it that is as tall as its content. */
  ratio?: number | undefined;
  /**
   * Lays the content out at this width in px, such as 1280, and makes it smaller or larger as a whole,
   * so that a real page fits. Without it the content is as wide as the window is drawn.
   */
  screenWidth?: number | undefined;
  /**
   * Another page of your site, shown in a frame. With `screenWidth` its media queries see that width.
   * It loads when it comes near the view. Default ratio with it `16 / 10`.
   */
  pageSrc?: string | undefined;
  /** What that page is called, for the frame. Needed with `interactive`. */
  pageTitle?: string | undefined;
  /**
   * Lets what is too tall be scrolled under the bar, instead of cutting it off. Give it a `ratio` or a
   * `maxHeight`, and the BrowserFrame a `label`. Default `false`.
   */
  scroll?: boolean | undefined;
  /** The greatest height of the part under the bar, in px or as a length such as `"20rem"`. */
  maxHeight?: number | string | undefined;
}

export type BrowserFrameScreenProps = BrowserFrameScreenOwnProps & PartProps<"div">;

/** React 18 writes the attribute only for a text, React 19 only for a boolean. */
const inert = { inert: Number.parseInt(version, 10) < 19 ? "" : true } as object;

const positive = (value: number | undefined) => (value && value > 0 ? value : undefined);

/** The part of a BrowserFrame under its bar, for a picture, components of yours or another page. */
export const BrowserFrameScreen = forwardRef<HTMLElement, BrowserFrameScreenProps>(
  function BrowserFrameScreen(
    { ratio, screenWidth, pageSrc, pageTitle, scroll = false, maxHeight, children, ...props },
    ref,
  ) {
    const { label, interactive } = useContext(FrameContext);
    const width = positive(screenWidth);
    const shape = positive(ratio) ?? (pageSrc ? 16 / 10 : undefined);
    const limit = typeof maxHeight === "number" ? `${maxHeight}px` : maxHeight;

    /**
     * How much smaller it is drawn, as a number that CSS works out: the angle whose opposite side is
     * the width there is, and whose near one is the width it is laid out at. So it is right in a
     * server's page, and follows the window without a script.
     */
    const scale = width ? `tan(atan2(100cqw, ${width}px))` : undefined;

    // Making something smaller leaves its room as it was. Only its height without a ratio is not known.
    const page = useRef<HTMLDivElement>(null);
    const [height, setHeight] = useState<number>();
    const isMeasured = width !== undefined && shape === undefined;
    useIsomorphicLayoutEffect(() => {
      const element = page.current;
      if (!isMeasured || !element) return;
      setHeight(element.offsetHeight);
      return observeSize(element, () => setHeight(element.offsetHeight), { box: "border-box" });
    }, [isMeasured]);

    const isPicture = !interactive;
    const named = label ? { role: isPicture ? "img" : "group", "aria-label": label } : undefined;

    const content = (
      <div
        data-slot="browser-frame-content"
        {...(isPicture ? inert : undefined)}
        className={shape ? (scroll ? "min-h-full" : "h-full") : undefined}
      >
        {pageSrc && !runsScript(pageSrc) ? (
          <iframe
            data-slot="browser-frame-page-frame"
            title={pageTitle ?? label ?? ""}
            loading="lazy"
            tabIndex={isPicture ? -1 : undefined}
            className="absolute inset-0 block size-full border-0"
            src={pageSrc}
          />
        ) : (
          children
        )}
      </div>
    );
    // A page in a frame scrolls by itself.
    const scrolls = scroll && !pageSrc;
    const inPage = scale ? `calc(${limit} / ${scale})` : limit;

    return usePart(
      "div",
      "browser-frame-screen",
      "relative w-full min-w-0 overflow-hidden bg-background @container",
      {
        ...props,
        children: (
          <div
            data-slot="browser-frame-view"
            {...(scrolls ? undefined : named)}
            className="relative w-full overflow-hidden"
            style={{
              aspectRatio: shape,
              maxHeight: limit,
              height:
                isMeasured && height !== undefined ? `calc(${height}px * ${scale})` : undefined,
            }}
          >
            <div
              ref={page}
              data-slot="browser-frame-page"
              className={cn(
                // A container, so that `@3xl:` in the content asks for the width it is laid out at.
                "@container",
                // The containing block of what is `fixed` in it, so that a bar of the page stays in it.
                "[contain:layout]",
                width && [
                  "absolute top-0 origin-top-left",
                  // Physical sides: left-0. The scale starts in this corner, whatever the direction.
                  "left-0",
                ],
                !width && shape && "absolute inset-0",
              )}
              style={
                {
                  width,
                  height: width && shape ? width / shape : undefined,
                  maxHeight: limit && scrolls ? inPage : undefined,
                  transform: scale && `scale(${scale})`,
                } as CSSProperties
              }
            >
              {scrolls ? (
                <ScrollBox
                  data-slot="browser-frame-scroller"
                  axis="y"
                  // It is a stop of Tab while something is hidden, and then it says what it is.
                  label={label as string}
                  role={label ? "group" : undefined}
                  className={cn("max-h-[inherit]", shape && "h-full")}
                >
                  {content}
                </ScrollBox>
              ) : (
                content
              )}
            </div>
          </div>
        ),
      },
      ref,
    );
  },
);
