import { cn } from "cn";
import { ArrowUpRightIcon } from "lucide-react";
import { type ForwardedRef, forwardRef, isValidElement, type ReactNode } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { textClasses } from "../../lib/type-classes.js";
import { unwrapElement } from "../../lib/unwrap-element.js";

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
   * Marks a link to another site with an arrow. `"auto"` does so for every address with a host that
   * isn't in `ownHosts`. Default `false`.
   */
  external?: boolean | "auto" | undefined;
  /** The hosts that are yours, for `external="auto"`: `["example.com", "docs.example.com"]`. */
  ownHosts?: readonly string[] | undefined;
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
    'Link: it has no address to lead to. For something to do, use a Button with variant="link" instead of href="#" or onClick alone. For a page still to come, leave both out.',
  );
}

/** Browsers skip spaces and control characters in front of an address, and line breaks and tabs within. */
function runsScript(place: unknown): boolean {
  if (typeof place !== "string" && !(place instanceof URL)) return false;
  const address = String(place).replace(/[\t\n\r]/g, "");
  let start = 0;
  while (start < address.length && address.charAt(start) <= " ") start++;
  return /^javascript:/i.test(address.slice(start));
}

/**
 * Whether an address leads to another site. It asks for a list of hosts and not for the page's, which a
 * server doesn't know: so the arrow is there from the start, or never.
 */
function leadsOutside(href: string, ownHosts: readonly string[]): boolean {
  // An address without a host, a mail address and a phone number lead to no other site.
  const [, address] = /^\s*((?:https?:)?[\\/]{2}[\s\S]*)$/i.exec(href) ?? [];
  if (address === undefined) return false;
  try {
    const { host } = new URL(address, "https://a.invalid");
    return !ownHosts.some((own) => own.toLowerCase() === host);
  } catch {
    return false;
  }
}

/** The sign after a link's words, for the eye only: the arrow, or an icon of the caller's. */
function mark(icon: ReactNode) {
  return (
    <span
      aria-hidden="true"
      data-slot="link-mark"
      className={cn(
        "select-none whitespace-nowrap text-muted-foreground [&_svg:not([class*='size-'])]:size-[0.8em] [&_svg]:ms-[0.2em] [&_svg]:inline-block [&_svg]:align-baseline",
        // The arrow points out of the text, whichever way it runs. Somebody's own icon may not turn.
        icon === undefined && "rtl:[&_svg]:-scale-x-100",
      )}
    >
      {/* A word joiner: no line ends between it and the letter before, so the mark is never alone on the next. */}
      {"\u2060"}
      {icon === undefined ? <ArrowUpRightIcon /> : icon}
    </span>
  );
}

const variantClasses = {
  underline: "underline decoration-current/75 hover:decoration-2 hover:decoration-current",
  quiet:
    "no-underline decoration-current hover:underline focus-visible:underline hover:decoration-1",
  plain: "no-underline",
} as const;

/**
 * A text link. Pass `render` to use your router's link. Without an address it is plain text that can't
 * be followed, for a page that isn't there yet.
 */
export const Link = forwardRef<HTMLElement, LinkProps>(function Link(
  {
    variant = "underline",
    tone = variant === "plain" ? undefined : "primary",
    external = false,
    ownHosts = [],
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
  const element = unwrapElement(render);
  const own = isValidElement<{ href?: unknown; to?: unknown; children?: ReactNode }>(element)
    ? element.props
    : {};
  const address = href ?? (typeof own.href === "string" ? own.href : undefined);
  // React 18 lets such an address through, and one that somebody typed would run in the page. A router's
  // link has its own in `href` or `to`, and that one counts more than ours.
  const runs = [href, own.href, own.to].some(runsScript);
  // Without an address of ours, a router's link knows by itself where it leads.
  const leads = !runs && (href != null || render !== undefined);
  const opens = newTab && leads;
  const outside = external === "auto" ? leadsOutside(address ?? "", ownHosts) : external;
  if (address === "#" || (!leads && props.onClick)) warnOfNoAddress();

  return usePart(
    "a",
    "link",
    cn(
      // The first class holds hidden text, which would otherwise escape a scrolling container.
      "[:where(&:has(.sr-only))]:relative wrap-break-word rounded-sm underline-offset-[0.2em]",
      // An outline and not a ring: it goes round both parts of a link that breaks over two lines, leaves
      // the lines above and below in sight, and is drawn in forced colours too.
      "outline-ring focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-offset-2",
      leads
        ? [
            "cursor-(--glowyx-cursor-action,pointer) decoration-1 transition-[text-decoration-color] duration-150 motion-reduce:transition-none",
            variantClasses[variant],
            textClasses({ tone }),
            visited &&
              "visited:text-[color-mix(in_oklab,--theme(--color-primary),--theme(--color-destructive))]",
          ]
        : [
            "cursor-default no-underline forced-colors:text-[GrayText]",
            variant !== "plain" && "text-muted-foreground",
          ],
      standalone && "inline-block min-h-6 min-w-6 max-w-full py-1",
    ),
    {
      ...props,
      // A router's link fails without an address. When it is left out, the words it had stay, in children.
      render: leads ? render : undefined,
      // What can't be followed can't be pressed either: with onClick only a mouse could.
      onClick: leads ? props.onClick : undefined,
      children: (
        <>
          {leads ? children : (own.children ?? children)}
          {leads && icon !== null && (icon !== undefined || outside || opens) && mark(icon)}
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
      ...(leads && href != null && { href }),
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
