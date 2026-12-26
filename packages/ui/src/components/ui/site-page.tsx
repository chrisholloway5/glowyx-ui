import { forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  cssLength,
  cssName,
  type PageLook,
  type PageLookScope,
  PageLookStyle,
} from "../../lib/page-look.js";
import { SkipLink, type SkipLinkItem } from "./skip-link.js";

export interface SitePageOwnProps {
  /** The page's own colours, corners and typefaces, from `definePageLook`. Default `null`: the app's. */
  look?: PageLook | null | undefined;
  /**
   * How far the look and the room for bars reach. `document` is for the one page in the window: dialogs
   * and menus, which stand at the end of the body, get its colours too. `element` is for a page beside
   * another or in a preview: what opens over it keeps the app's colours. Default `document`.
   */
  scope?: PageLookScope | undefined;
  /**
   * How high the header is that sticks to the top, as a CSS length. What is jumped to or focused stops
   * below it. A bar with `useEdgeInset` measures itself, and then its height holds. Default `4rem`.
   */
  headerHeight?: string | undefined;
  /**
   * The same for a bar that is fixed to the window's foot. The page also gets that much room at its end.
   * Not for a bar that sticks there: it takes its own room. Default `0px`.
   */
  barHeight?: string | undefined;
  /**
   * The links that the first press of Tab shows. An empty list leaves them out, for a page inside an app
   * that has its own. Default: one, "Skip to content", to `#main`.
   */
  skipLinks?: readonly SkipLinkItem[] | undefined;
  /** Accessible name of the landmark round several skip links. Default "Skip links". */
  skipLinksLabel?: string | undefined;
  /** The nonce for the page's style elements, on a site with a content security policy. */
  nonce?: string | undefined;
}

export type SitePageProps = SitePageOwnProps & Omit<PartProps<"div">, keyof SitePageOwnProps>;

const toContent: readonly SkipLinkItem[] = [{ href: "#main", label: "Skip to content" }];

/**
 * The room that bars take. `!important`, since `useEdgeInset` writes its own sum into the page's style
 * attribute, on top of what stands here. It would count the header twice; the variable it writes there
 * wins by itself. The half rem is for the ring of what has the focus.
 *
 * `--glowyx-kept-top` is what the padding keeps clear already, and headings take it off their scroll margin.
 * A frame in a page doesn't scroll by itself, so its padding does nothing and its headings need their margin.
 */
function insetRules(header: string, bar: string, page: string, whole: boolean): string {
  const top = cssLength(header, "headerHeight");
  const bottom = cssLength(bar, "barHeight");
  return [
    `${page}{--glowyx-inset-top:${top};--glowyx-inset-bottom:${bottom};--glowyx-site-page-bar:${bottom};--glowyx-kept-top:${whole ? "var(--glowyx-inset-top)" : "0px"};`,
    "scroll-padding-top:calc(var(--glowyx-inset-top) + 1.25rem)!important;",
    "scroll-padding-bottom:calc(var(--glowyx-inset-bottom) + 1.25rem)!important}",
    whole && `@media (prefers-reduced-motion:no-preference){${page}{scroll-behavior:smooth}}`,
  ]
    .filter(Boolean)
    .join("");
}

/**
 * The frame of a whole page. Its children are the site's header, SitePageMain and the footer, in this
 * order and as direct children, so that each is the landmark it should be. One page with the scope
 * `document` at a time: of two, the later one wins.
 */
export const SitePage = forwardRef<HTMLElement, SitePageProps>(function SitePage(
  {
    look = null,
    scope = "document",
    headerHeight = "4rem",
    barHeight = "0px",
    skipLinks = toContent,
    skipLinksLabel,
    nonce,
    children,
    ...props
  },
  ref,
) {
  const whole = scope === "document";
  const inset = `${headerHeight} ${barHeight}`;
  const [only] = skipLinks;
  return usePart(
    "div",
    "site-page",
    // Clip, not hidden: a hidden overflow would hold what is sticky inside.
    `relative box-border flex w-full min-w-0 flex-col overflow-x-clip bg-background pb-[var(--glowyx-site-page-bar,0px)] text-foreground print:min-h-0 ${
      whole ? "min-h-svh" : "min-h-full"
    }`,
    {
      ...props,
      children: (
        <>
          {skipLinks.length === 1 && only ? (
            <SkipLink href={only.href}>{only.label}</SkipLink>
          ) : (
            <SkipLink links={skipLinks} label={skipLinksLabel} />
          )}
          {/* In their place and without `href`: React 19 would leave them in the head when the page goes. */}
          <style
            data-slot="site-page-inset"
            nonce={nonce}
            suppressHydrationWarning={nonce !== undefined}
            // biome-ignore lint/security/noDangerouslySetInnerHtml: as a child, quotation marks would arrive as entities. cssLength and cssName let nothing through that ends the element.
            dangerouslySetInnerHTML={{
              __html: insetRules(
                headerHeight,
                barHeight,
                whole ? ":root" : `[data-inset="${cssName(inset)}"]`,
                whole,
              ),
            }}
          />
          {look && <PageLookStyle look={look} scope={scope} nonce={nonce} />}
          {children}
        </>
      ),
    },
    ref,
    {
      "data-scope": scope,
      "data-inset": whole ? undefined : inset,
      "data-page-look": look?.name,
    },
  );
});

export type SitePageMainProps = PartProps<"main">;

/**
 * What the page is about, between the header and the footer. Its id is `main`, which the skip link leads
 * to. In an app that has a `main` already, `render={<div />}` makes it an ordinary element.
 */
export const SitePageMain = forwardRef<HTMLElement, SitePageMainProps>(
  function SitePageMain(props, ref) {
    // No tabindex: Skip Link lends one for the jump. One that stays would focus all of it at each click.
    return usePart("main", "site-page-main", "w-full min-w-0 grow", props, ref, { id: "main" });
  },
);
