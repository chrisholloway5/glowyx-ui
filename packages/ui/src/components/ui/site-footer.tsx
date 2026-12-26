"use client";

import { cn } from "cn";
import { ChevronDownIcon } from "lucide-react";
import {
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { buttonVariants } from "../../lib/button-variants.js";
import { isCurrentPath } from "../../lib/nav-item-classes.js";
import { Badge } from "./badge.js";
import { Container, type ContainerOwnProps } from "./container.js";
import { Link, type LinkProps } from "./link.js";

export interface SiteFooterOwnProps {
  /** The most room its content takes, as Container has it. Default "lg". */
  width?: ContainerOwnProps["size"] | undefined;
  /** "plain" has no look, "line" a hairline at the top, "muted" a quiet fill. Default "plain". */
  variant?: "plain" | "line" | "muted" | undefined;
  /** Lets a wide, faint light rise from its lower edge in dark mode. Default false. */
  glow?: boolean | undefined;
  /** The address of the page people are on, such as "/pricing". The link to it says so. */
  path?: string | null | undefined;
}
export type SiteFooterProps = SiteFooterOwnProps & PartProps<"footer">;

const PathContext = createContext<string | null | undefined>(undefined);

const variants = {
  plain: "",
  line: "border-border border-t",
  muted: "bg-muted forced-colors:border-t",
};

/**
 * The end of a website. Put it last in the page, after `main` and not in it. It holds a
 * `SiteFooterMain` with groups of links, a `SiteFooterBar`, or both.
 */
export const SiteFooter = forwardRef<HTMLElement, SiteFooterProps>(function SiteFooter(
  { width = "lg", variant = "plain", glow = false, path, children, ...props },
  ref,
) {
  return usePart(
    "footer",
    "site-footer",
    cn(
      // The strip that a phone keeps for its own gestures stays free.
      "relative isolate w-full min-w-0 overflow-x-clip pt-12 pb-[max(2rem,env(safe-area-inset-bottom,0px))] text-foreground text-sm/5",
      // With one row alone there is no need for so much room above it.
      "not-has-data-[slot=site-footer-main]:pt-8",
      variants[variant],
      glow &&
        "before:pointer-events-none before:absolute before:inset-0 before:-z-1 before:bg-[radial-gradient(50%_100%_at_50%_100%,color-mix(in_oklab,var(--glow-1,transparent)_calc(var(--glow-dark,0)*16%),transparent),transparent)] forced-colors:before:hidden print:before:hidden",
    ),
    {
      ...props,
      children: (
        <PathContext.Provider value={path}>
          <Container size={width}>{children}</Container>
        </PathContext.Provider>
      ),
    },
    ref,
    { "data-variant": variant, "data-glow": glow ? "" : undefined },
  );
});

interface Groups {
  headingLevel: 2 | 3 | 4 | 5 | 6;
  folds: boolean;
}
const GroupsContext = createContext<Groups>({ headingLevel: 2, folds: false });

export interface SiteFooterMainOwnProps {
  /** What stands beside the groups, and above them when room is short: a `SiteFooterBrand`. */
  brand?: ReactNode | undefined;
  /** How many groups wide the brand is while it stands beside them. Default 2. */
  brandSpan?: 1 | 2 | 3 | undefined;
  /** The name of the landmark with all links in it. Default "Footer". */
  label?: string | undefined;
  /** The level of the groups' headings. Default 2. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /**
   * What the groups do on a narrow screen, below 40rem: "open" shows all links, "fold" only the
   * headings, each a button that opens its links. Default "open".
   */
  phone?: "open" | "fold" | undefined;
}
export type SiteFooterMainProps = SiteFooterMainOwnProps & PartProps<"div">;

const spans = { 1: "basis-36", 2: "basis-80", 3: "basis-124" };

/** The brand and the groups of links: `SiteFooterGroup`s as children, the brand in its prop. */
export const SiteFooterMain = forwardRef<HTMLElement, SiteFooterMainProps>(function SiteFooterMain(
  { brand, brandSpan = 2, label = "Footer", headingLevel = 2, phone = "open", children, ...props },
  ref,
) {
  const folds = phone === "fold";
  const groups = useMemo<Groups>(() => ({ headingLevel, folds }), [headingLevel, folds]);
  return usePart(
    "div",
    "site-footer-main",
    // In a row that wraps the brand gets a line of its own as soon as the groups lack room beside it.
    "flex flex-wrap gap-x-12 gap-y-10",
    {
      ...props,
      children: (
        <>
          {brand != null && brand !== false && (
            <div
              data-slot="site-footer-aside"
              className={cn("min-w-0 max-w-full grow", spans[brandSpan])}
            >
              {brand}
            </div>
          )}
          <nav
            data-slot="site-footer-nav"
            aria-label={label}
            className={cn(
              // As many columns of 9rem as fit, and two on a phone, unless large text leaves no room.
              "grid min-w-0 max-w-full grow-999 basis-112 grid-cols-[repeat(auto-fit,minmax(min(100%,min(9rem,max(8rem,(100%-1.5rem)/2))),1fr))] gap-x-6 gap-y-8",
              folds && "max-sm:grid-cols-1 max-sm:gap-0",
            )}
          >
            <GroupsContext.Provider value={groups}>{children}</GroupsContext.Provider>
          </nav>
        </>
      ),
    },
    ref,
    { "data-phone": phone },
  );
});

export type SiteFooterBrandProps = PartProps<"div">;

/** The logo or the name, a line on what the site is, and its links elsewhere. */
export const SiteFooterBrand = forwardRef<HTMLElement, SiteFooterBrandProps>(
  function SiteFooterBrand(props, ref) {
    return usePart(
      "div",
      "site-footer-brand",
      "flex max-w-md flex-col items-start gap-4 text-muted-foreground wrap-anywhere",
      props,
      ref,
    );
  },
);

export interface SiteFooterGroupOwnProps {
  /** What its links have in common, such as "Product". */
  heading: string;
}
export type SiteFooterGroupProps = SiteFooterGroupOwnProps & PartProps<"div">;

/** Some links under a heading: `SiteFooterLink`s. */
export const SiteFooterGroup = forwardRef<HTMLElement, SiteFooterGroupProps>(
  function SiteFooterGroup({ heading, children, ...props }, ref) {
    const { headingLevel, folds } = useContext(GroupsContext);
    const id = useId();
    // Open in the server's HTML, so that everybody gets the links who has no script.
    const [open, setOpen] = useState(true);
    useEffect(() => {
      if (folds) setOpen(false);
    }, [folds]);
    const Heading = `h${headingLevel}` as "h2";
    return usePart(
      "div",
      "site-footer-group",
      cn("min-w-0", folds && "max-sm:border-border max-sm:border-b max-sm:first:border-t"),
      {
        ...props,
        children: (
          <>
            <Heading
              id={id}
              data-slot="site-footer-heading"
              className={cn(
                "m-0 font-medium text-foreground text-sm/5 wrap-break-word",
                folds ? "sm:mb-2" : "mb-2",
              )}
            >
              {/* Twice, and the styles take one of them away for everybody, screen readers too. */}
              {folds ? (
                <>
                  <span data-slot="site-footer-heading-text" className="max-sm:hidden">
                    {heading}
                  </span>
                  <button
                    type="button"
                    data-slot="site-footer-toggle"
                    aria-expanded={open}
                    aria-controls={`${id}-links`}
                    onClick={() => setOpen(!open)}
                    className="flex min-h-11 w-full cursor-(--glowyx-cursor-action,pointer) items-center justify-between gap-3 rounded-sm py-2 text-start font-medium focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset sm:hidden"
                  >
                    <span data-slot="site-footer-toggle-text" className="min-w-0 wrap-anywhere">
                      {heading}
                    </span>
                    <ChevronDownIcon
                      aria-hidden="true"
                      data-slot="site-footer-chevron"
                      className={cn(
                        "size-4 shrink-0 text-muted-foreground transition-transform duration-150 motion-reduce:transition-none",
                        open && "rotate-180",
                      )}
                    />
                  </button>
                </>
              ) : (
                heading
              )}
            </Heading>
            <ul
              id={`${id}-links`}
              data-slot="site-footer-links"
              aria-labelledby={id}
              className={cn(
                "m-0 flex list-none flex-col p-0",
                // By a class for narrow screens: what is folded there is open on a wide one.
                folds && (open ? "max-sm:pb-3" : "max-sm:not-print:hidden"),
              )}
            >
              <ListContext.Provider value={true}>{children}</ListContext.Provider>
            </ul>
          </>
        ),
      },
      ref,
    );
  },
);

/** Whether a link is in a list, and so brings an item of it. */
const ListContext = createContext(false);

export interface SiteFooterLinkOwnProps {
  /** A word or two after the link, such as "Hiring". */
  badge?: ReactNode | undefined;
}
export type SiteFooterLinkProps = SiteFooterLinkOwnProps & Omit<LinkProps, "variant" | "tone">;

/**
 * A link in a `SiteFooterGroup` or a `SiteFooterBar`. It takes the props of Link: `external` marks one
 * to another site.
 */
export const SiteFooterLink = forwardRef<HTMLElement, SiteFooterLinkProps>(function SiteFooterLink(
  { badge, href, className, children, ...props },
  ref,
) {
  const path = useContext(PathContext);
  const inList = useContext(ListContext);
  const isCurrent = href !== undefined && isCurrentPath(href, path, "exact");
  const link = (
    <Link
      data-slot="site-footer-link"
      {...props}
      ref={ref}
      href={href}
      variant="quiet"
      tone="muted"
      aria-current={props["aria-current"] ?? (isCurrent ? "page" : undefined)}
      className={cn(
        "inline-block max-w-full py-1 hover:text-foreground [&[aria-current]:not([aria-current=false])]:font-medium [&[aria-current]:not([aria-current=false])]:text-foreground pointer-coarse:py-2.5",
        className,
      )}
    >
      {children}
      {badge != null && badge !== false && (
        <>
          {" "}
          <Badge variant="secondary" className="ms-1 -my-0.5 align-middle">
            {badge}
          </Badge>
        </>
      )}
    </Link>
  );
  if (!inList) return link;
  return (
    <li data-slot="site-footer-item" className="m-0 min-w-0">
      {link}
    </li>
  );
});

export interface SiteFooterSocialOwnProps {
  /** The name of the place it leads to, such as "Our photos on Pixelfed". It isn't shown. */
  label: string;
}
export type SiteFooterSocialProps = SiteFooterSocialOwnProps & PartProps<"a">;

/** A link to another place of yours, with an icon that you bring. */
export const SiteFooterSocial = forwardRef<HTMLElement, SiteFooterSocialProps>(
  function SiteFooterSocial({ label, children, ...props }, ref) {
    return usePart(
      "a",
      "site-footer-social",
      cn(
        buttonVariants({ variant: "ghost", size: "icon" }),
        "size-9 text-muted-foreground hover:text-foreground pointer-coarse:size-11 [&_svg:not([class*='size-'])]:size-4.5",
      ),
      {
        ...props,
        children: (
          <span aria-hidden="true" data-slot="site-footer-social-icon" className="inline-flex">
            {children}
          </span>
        ),
      },
      ref,
      { "aria-label": label },
    );
  },
);

export type SiteFooterBarProps = PartProps<"div">;

/**
 * The last row: the copyright first, then the legal links, the language and the theme at the other
 * side. Write the year as text: a server and a browser may not be in the same one.
 */
export const SiteFooterBar = forwardRef<HTMLElement, SiteFooterBarProps>(
  function SiteFooterBar(props, ref) {
    return usePart(
      "div",
      "site-footer-bar",
      cn(
        "flex min-w-0 flex-wrap items-center gap-x-6 gap-y-2 text-muted-foreground wrap-break-word [:where(&)>:where(:first-child):not(br)]:me-auto [:where(&)>*]:min-w-0",
        // With several links on a phone the copyright has a line of its own, or it would tear them apart.
        "max-sm:[:where(&:has(>:nth-child(3)))>:where(:first-child)]:basis-full",
        // Below the groups a line sets it apart.
        "[[data-slot=site-footer-main]~&]:mt-10 [[data-slot=site-footer-main]~&]:border-border [[data-slot=site-footer-main]~&]:border-t [[data-slot=site-footer-main]~&]:pt-6",
      ),
      props,
      ref,
    );
  },
);
