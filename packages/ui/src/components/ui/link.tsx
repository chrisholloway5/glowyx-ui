import { cn } from "cn";
import { type ForwardedRef, forwardRef, isValidElement, type ReactNode } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { textClasses } from "../../lib/type-classes.js";
import { LinkMark } from "./link-mark.js";

export interface LinkOwnProps {
  /**
   * `underline` is always underlined, for links among other words. `quiet` is underlined under the
   * pointer and with focus, for lists of links. `plain` looks like the text around it, for a card or a
   * heading that is one link. Default `"underline"`.
   */
  variant?: "underline" | "quiet" | "plain" | undefined;
  /** The colour. Default `"primary"`; a `plain` link takes the colour around it. */
  tone?: "primary" | "default" | "muted" | "error" | undefined;
  /**
   * Marks a link to another site with an arrow. `"auto"` does so when the address has another host than
   * the page. Default `false`.
   */
  external?: boolean | "auto" | undefined;
  /**
   * Opens the link in a new tab, and says so: with the arrow, and with words for screen readers.
   * Default `false`, or `true` with `target="_blank"`.
   */
  newTab?: boolean | undefined;
  /** The words for screen readers when it opens a new tab. Default `"opens in a new tab"`. */
  newTabLabel?: string | undefined;
  /** What stands after the words, for the eye only. Default: the arrow, where one is due. `null` leaves it out. */
  icon?: ReactNode | undefined;
  /** For a link that isn't among other words: at least 24px high, so that a finger finds it. Default `false`. */
  standalone?: boolean | undefined;
  /** Shows links that the reader has been to in another colour. Default `false`. */
  visited?: boolean | undefined;
}

export type LinkProps = LinkOwnProps & PartProps<"a">;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

let warned = false;

/** Says once that a link needs a place to lead to: `href="#"` throws the reader to the top of the page. */
function warnOfNoAddress() {
  if (warned) return;
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    return;
  }
  warned = true;
  console.warn(
    'Link: it has no address to lead to. For something to do, use a Button with variant="link" instead of href="#" or onClick alone. For the page people are on, leave both out.',
  );
}

/** Browsers skip spaces and control characters in front of an address, and line breaks and tabs within. */
const runsScript = (href: string) =>
  // biome-ignore lint/suspicious/noControlCharactersInRegex: they are what a browser skips.
  /^[\u0000-\u0020]*javascript:/i.test(href.replace(/[\t\n\r]/g, ""));

const variantClasses = {
  underline: "underline decoration-current/75 hover:decoration-2 hover:decoration-current",
  quiet:
    "no-underline decoration-current hover:underline focus-visible:underline hover:decoration-1",
  plain: "no-underline",
} as const;

/**
 * A text link. Pass `render` to use your router's link. Without an address it is plain text that can't
 * be followed, for the page people are on.
 */
export const Link = forwardRef<HTMLElement, LinkProps>(function Link(
  {
    variant = "underline",
    tone = variant === "plain" ? undefined : "primary",
    external = false,
    target,
    newTab = target === "_blank",
    newTabLabel = "opens in a new tab",
    icon,
    standalone = false,
    visited = false,
    href,
    rel,
    render,
    children,
    "aria-label": label,
    ...props
  },
  ref,
) {
  const inner = isValidElement<{ href?: unknown }>(render) ? render.props.href : undefined;
  const address = href ?? (typeof inner === "string" ? inner : undefined);
  // React 18 lets such an address through, and one that somebody typed would run in the page.
  const safe = href !== undefined && runsScript(href) ? undefined : href;
  // A router's link may name its place in another way, such as `to`.
  const leads = safe !== undefined || (render !== undefined && href === undefined);
  const opens = newTab && leads;
  if (address === "#" || (!leads && props.onClick)) warnOfNoAddress();

  return usePart(
    "a",
    "link",
    cn(
      // The first class holds hidden text, which would otherwise escape a scrolling container.
      "[:where(&:has(.sr-only))]:relative wrap-break-word rounded-sm underline-offset-[0.2em]",
      // An outline and not a ring: it goes round both parts of a link that breaks over two lines, leaves
      // the lines above and below in sight, and is drawn in forced colours too.
      "outline-ring focus-visible:outline-[3px] focus-visible:outline-offset-2",
      leads
        ? [
            "cursor-pointer decoration-1 transition-[text-decoration-color] duration-150 motion-reduce:transition-none",
            variantClasses[variant],
            textClasses({ tone }),
            visited &&
              "visited:text-[color-mix(in_oklab,--theme(--color-primary),--theme(--color-destructive))]",
          ]
        : [
            "cursor-default no-underline forced-colors:text-[GrayText]",
            variant !== "plain" && "text-muted-foreground",
          ],
      standalone && "inline-block min-h-6 min-w-6 py-1",
    ),
    {
      ...props,
      // A router's link fails without an address.
      render: leads ? render : undefined,
      children: (
        <>
          {children}
          {leads && icon !== null && (icon !== undefined || external || opens) && (
            <LinkMark
              href={
                external === "auto" && !opens && icon === undefined ? (address ?? "") : undefined
              }
            >
              {icon}
            </LinkMark>
          )}
          {opens && (
            <span data-slot="link-note" className="sr-only">
              {/* A space that no browser drops at the start of a box, so that the words don't run together. */}
              {`\u00a0(${newTabLabel})`}
            </span>
          )}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      "data-variant": variant,
      "data-tone": tone,
      // Left out rather than undefined, which would take away what a router's link has set itself.
      ...(safe !== undefined && { href: safe }),
      ...(opens
        ? {
            target: "_blank",
            rel: [...new Set(["noopener", ...(rel?.split(/\s+/) ?? [])])].join(" "),
          }
        : { ...(target && { target }), ...(rel && { rel }) }),
      // An aria-label takes the place of all the words inside, those about the new tab too.
      ...(label && { "aria-label": opens ? `${label} (${newTabLabel})` : label }),
      ...(!leads && { role: "link", "aria-disabled": "true" }),
    },
  );
});
