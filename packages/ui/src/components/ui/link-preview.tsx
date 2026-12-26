"use client";

import { cn } from "cn";
import { LinkIcon, XIcon } from "lucide-react";
import { type CSSProperties, forwardRef, type ReactElement, type ReactNode, useState } from "react";
import { useImageStatus } from "../../hooks/use-image-status.js";
import type { PartProps } from "../../hooks/use-part.js";
import { shortAddress } from "../../lib/link-preview-address.js";
import { safeUrl, sourceHost } from "../../lib/safe-url.js";
import { textClasses, textLines } from "../../lib/type-classes.js";
import { IconButton } from "./icon-button.js";
import { Image } from "./image.js";
import { Link } from "./link.js";
import { LinkArea, LinkOverlay } from "./link-overlay.js";
import { Skeleton } from "./skeleton.js";

type Layout = "card" | "row" | "inline";
type Size = "sm" | "md" | "lg";

/** The words that a preview writes itself. */
export interface LinkPreviewLabels {
  /** The name of the button that removes it. Default `"Remove preview of Tide tables for March"`. */
  remove: (title: string) => string;
  /** What screen readers add to a link that opens a new tab. Default `"opens in a new tab"`. */
  newTab: string;
}

const englishLabels: LinkPreviewLabels = {
  remove: (title) => `Remove preview of ${title}`,
  newTab: "opens in a new tab",
};

interface Look {
  /**
   * `card` has the picture above the text, `row` has a small one at the end, and `inline` is an icon and the
   * title within a sentence. Default `"row"`.
   */
  layout?: Layout | undefined;
  /** The size of the text, the room around it and the picture of a `row`. Default `"md"`. */
  size?: Size | undefined;
  /** A line around it, or a quiet ground. Default `"outline"`. */
  surface?: "outline" | "muted" | undefined;
  /**
   * How many lines the text gets below the title. A title that takes two leaves the text one fewer, so that
   * all are of one height. `0` leaves the text out. Default `2`.
   */
  lines?: number | undefined;
}

export interface LinkPreviewOwnProps extends Look {
  /** Where it leads. Only `http`, `https`, `mailto` and an address in your own site become a link. */
  href: string;
  /** The title of the page. Default: the address. */
  title?: string | undefined;
  description?: string | undefined;
  /**
   * The address of a picture, or an element that fills the box. A picture that can't be loaded takes its box
   * with it; an element sees to that itself.
   */
  image?: string | ReactElement | undefined;
  /** What the picture shows, where that says more than the title. Default `""`, a decoration. */
  imageAlt?: string | undefined;
  /** What the site calls itself. Its real address always stands beside it. */
  site?: string | undefined;
  /** The address of the site's small icon, or an element. Default: the first letter of its address. */
  icon?: string | ReactElement | undefined;
  /** `error` shows the plain address, which is still a link. Default `"ready"`. */
  status?: "ready" | "loading" | "error" | undefined;
  /** Adds a button that removes it. Taking it away is up to you. Not for `inline`. */
  onRemove?: (() => void) | undefined;
  /** Opens the link in a new tab, and says so. Default `false`. */
  newTab?: boolean | undefined;
  /** Your router's link, in place of a plain one. */
  linkRender?: ReactElement | undefined;
  /** The words, for a page in another language. */
  labels?: Partial<LinkPreviewLabels> | undefined;
}

export type LinkPreviewProps = LinkPreviewOwnProps &
  Omit<PartProps<"div">, keyof LinkPreviewOwnProps | "children">;

const texts = {
  sm: textClasses({ size: "caption" }),
  md: textClasses({ size: "body-sm" }),
  lg: textClasses({ size: "body" }),
} as const;
const small = { sm: texts.sm, md: texts.sm, lg: texts.md } as const;
const pads = { sm: "p-2.5", md: "p-3", lg: "p-4" } as const;
const gaps = { sm: "gap-2.5", md: "gap-3", lg: "gap-4" } as const;
const surfaces = {
  outline: "border-border bg-card text-card-foreground",
  // Its line shows in forced colours alone, where no ground does.
  muted: "border-transparent bg-muted text-foreground",
} as const;

const wholeLines = (lines: number) => Math.max(0, Math.round(lines) || 0);

const boxClasses = (layout: Layout, size: Size, surface: "outline" | "muted") =>
  cn(
    "flex w-full min-w-0 overflow-clip rounded-(--glowyx-link-preview-radius,var(--glowyx-radius-card,--theme(--radius-xl))) border",
    texts[size],
    surfaces[surface],
    layout === "card" ? "flex-col" : cn("items-center", pads[size], gaps[size]),
  );

/** The box of the picture: the shape that most sites make theirs for, or a square as high as the text. */
function Picture({
  layout,
  lines,
  children,
}: {
  layout: Layout;
  lines: number;
  children: ReactNode;
}) {
  const isCard = layout === "card";
  return (
    <div
      data-slot="link-preview-picture"
      className={cn(
        "relative shrink-0 overflow-clip [&>:is(img,svg,picture,video)]:absolute [&>:is(img,svg,picture,video)]:inset-0 [&>:is(img,svg,picture,video)]:size-full [&>:is(img,video)]:object-cover",
        isCard
          ? "aspect-[1.91] w-full"
          : "aspect-square rounded-[calc(var(--radius)*0.75)] forced-colors:border",
      )}
      style={isCard ? undefined : { width: `min(33%, ${lines + 2}lh)` }}
    >
      {children}
    </div>
  );
}

/** The site, the title and the text, with the room for all lines from the start. */
function Words({
  lines,
  className,
  children,
}: {
  lines: number;
  className?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div
      data-slot="link-preview-text"
      className={cn("flex min-w-0 flex-1 flex-col", className)}
      style={{ minHeight: `${lines + 2}lh` }}
    >
      {children}
    </div>
  );
}

const iconClasses =
  "relative inline-flex shrink-0 select-none items-center justify-center overflow-clip rounded-sm font-medium uppercase leading-none [&>:is(img,svg)]:size-full [&>img]:object-contain";

/** The site's icon, or the first letter of its address where there is none or it can't be loaded. */
function SiteIcon({
  icon,
  domain,
  className,
}: {
  icon: LinkPreviewOwnProps["icon"];
  domain: string;
  className: string;
}) {
  const src =
    typeof icon === "string"
      ? safeUrl(icon, { schemes: ["http", "https", "data", "blob"] })?.href
      : undefined;
  const { status, ...image } = useImageStatus(src);
  const own = typeof icon === "object" ? icon : null;
  const drawn = src !== undefined && status !== "error";
  const [letter] = domain;
  return (
    <span
      aria-hidden="true"
      data-slot="link-preview-icon"
      className={cn(
        iconClasses,
        !own && !drawn && letter && "bg-foreground/10 forced-colors:border",
        className,
      )}
    >
      {own ??
        (drawn ? (
          <img
            {...image}
            src={src}
            alt=""
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            draggable={false}
          />
        ) : letter ? (
          <span data-slot="link-preview-letter" className="text-[0.65em]">
            {letter}
          </span>
        ) : (
          <LinkIcon />
        ))}
    </span>
  );
}

/** The bars of a preview that isn't there yet. Each stands in a line of the text's own height. */
function Waiting({
  layout,
  size,
  surface,
  lines,
  image,
}: {
  layout: Layout;
  size: Size;
  surface: "outline" | "muted";
  lines: number;
  image: boolean;
}) {
  // On a ground of their own colour nobody would see them.
  const tint = surface === "muted" && "bg-foreground/10";
  const widths = ["w-2/5", "w-4/5", ...Array.from({ length: lines }, () => "w-full")];
  const picture = image && (
    <Picture layout={layout} lines={lines}>
      <Skeleton className={cn("absolute inset-0 rounded-none", tint)} />
    </Picture>
  );
  return (
    <>
      {layout === "card" && picture}
      <Words lines={lines} className={layout === "card" ? pads[size] : "justify-center"}>
        {widths.map((width, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: bars without a state
          <div key={i} data-slot="link-preview-line" className="flex h-[1lh] items-center">
            <Skeleton className={cn("h-[0.6lh]", width, tint)} />
          </div>
        ))}
      </Words>
      {layout === "row" && picture}
    </>
  );
}

const waitingWord = "inline-block h-[0.8em] w-32 max-w-full align-middle";

export interface LinkPreviewSkeletonOwnProps extends Look {
  /** Whether it keeps room for a picture. Default `true`. */
  image?: boolean | undefined;
}

export type LinkPreviewSkeletonProps = LinkPreviewSkeletonOwnProps &
  Omit<PartProps<"div">, keyof LinkPreviewSkeletonOwnProps | "children">;

/** The room of a preview whose address isn't known yet. Hidden from screen readers. */
export const LinkPreviewSkeleton = forwardRef<HTMLElement, LinkPreviewSkeletonProps>(
  function LinkPreviewSkeleton(
    {
      layout = "row",
      size = "md",
      surface = "outline",
      lines = 2,
      image = true,
      className,
      ...props
    },
    ref,
  ) {
    const inline = layout === "inline";
    return (
      <LinkArea
        ref={ref}
        render={inline ? <span /> : undefined}
        aria-hidden="true"
        data-slot="link-preview-skeleton"
        data-layout={layout}
        data-size={size}
        className={cn(!inline && boxClasses(layout, size, surface), className)}
        {...props}
      >
        {inline ? (
          <Skeleton render={<span />} className={waitingWord} />
        ) : (
          <Waiting {...{ layout, size, surface, image }} lines={wholeLines(lines)} />
        )}
      </LinkArea>
    );
  },
);

/**
 * What an address leads to: the site, the title, a line of text and a picture, all of it one link. The data
 * is yours, since a browser can't read the pages of other sites.
 */
export const LinkPreview = forwardRef<HTMLElement, LinkPreviewProps>(function LinkPreview(
  {
    href,
    title,
    description,
    image,
    imageAlt = "",
    site,
    icon,
    layout = "row",
    size = "md",
    surface = "outline",
    status = "ready",
    lines: ownLines = 2,
    onRemove,
    newTab = false,
    linkRender,
    labels: ownLabels,
    render,
    className,
    ...props
  },
  ref,
) {
  const labels = { ...englishLabels, ...ownLabels };
  const lines = wholeLines(ownLines);
  const [broken, setBroken] = useState<string>();

  const safe = safeUrl(href);
  const domain = sourceHost(safe?.href);
  const address = shortAddress(href);
  const name = title?.trim() || address;
  // From right to left "163.com/…/bank.example" would begin with the bank. So an address never is.
  const nameDir = title?.trim() ? undefined : "ltr";
  // An address of your own site has no name to show. One that isn't safe shows what it is.
  const place = domain || (safe && !/^mailto:/i.test(safe.href) ? "" : address);
  const inline = layout === "inline";
  const failed = status === "error";
  const loading = status === "loading";
  const hasBox = !inline && !failed;
  const link = {
    href: safe?.href,
    render: linkRender,
    newTab,
    newTabLabel: labels.newTab,
    icon: null,
    // In a card the place stands beside the link for the eye, and in its name for the ear.
    "aria-label": hasBox && title?.trim() && place ? `${name}, ${place}` : undefined,
  };

  const src =
    typeof image === "string"
      ? safeUrl(image, { schemes: ["http", "https", "data", "blob"] })?.href
      : undefined;
  const drawn = src ? src !== broken : typeof image === "object" && image !== null;
  const picture = drawn && (
    <Picture layout={layout} lines={lines}>
      {src ? (
        <Image
          src={src}
          alt={imageAlt}
          ratio={layout === "card" ? 1.91 : 1}
          shape="square"
          fallback={null}
          referrerPolicy="no-referrer"
          onStatusChange={(now) => setBroken(now === "error" ? src : undefined)}
        />
      ) : (
        image
      )}
    </Picture>
  );

  let content: ReactNode;
  if (failed) {
    content = safe ? (
      <Link {...link} className="wrap-anywhere min-w-0">
        <bdi dir="ltr">{address}</bdi>
      </Link>
    ) : (
      <span data-slot="link-preview-address" className="wrap-anywhere min-w-0">
        <bdi dir="ltr">{address}</bdi>
      </span>
    );
  } else if (loading) {
    content = inline ? (
      <Skeleton render={<span />} className={waitingWord} />
    ) : (
      <Waiting {...{ layout, size, surface, lines }} image />
    );
  } else if (inline) {
    const words = (
      <>
        <SiteIcon
          {...{ icon, domain }}
          className="-mt-[0.15em] mx-[0.15em] size-[1.1em] align-middle"
        />
        {/* A word joiner: no line ends between the icon and the title. */}
        <span aria-hidden="true">{"\u2060"}</span>
        <bdi dir={nameDir} data-slot="link-preview-title" className="font-medium">
          {name}
        </bdi>
        {title?.trim() && place && (
          <>
            {" "}
            <span data-slot="link-preview-domain" className="wrap-anywhere text-muted-foreground">
              <bdi dir="ltr">{place}</bdi>
            </span>
          </>
        )}
      </>
    );
    const ground =
      "wrap-anywhere box-decoration-clone rounded-[calc(var(--radius)*0.5)] bg-muted px-[0.35em] py-[0.1em] text-foreground";
    content = safe ? (
      <Link {...link} variant="quiet" tone="default" className={ground}>
        {words}
      </Link>
    ) : (
      <span className={ground}>{words}</span>
    );
  } else {
    content = (
      <>
        {layout === "card" && picture}
        <Words
          lines={lines}
          className={cn(
            layout === "card" ? pads[size] : "justify-center",
            onRemove && !drawn && "pe-10",
          )}
        >
          {(place || site || icon) && (
            <span
              data-slot="link-preview-site"
              className="flex min-h-[1lh] items-center text-muted-foreground"
            >
              <SiteIcon {...{ icon, domain }} className="me-1.5 size-4 text-base" />
              <span
                data-slot="link-preview-place"
                className={cn("flex min-w-0 flex-1 flex-wrap gap-x-1 overflow-clip", small[size])}
              >
                {place && (
                  <span
                    data-slot="link-preview-domain"
                    // In the name of the link.
                    aria-hidden={safe ? true : undefined}
                    className="wrap-anywhere min-w-0"
                  >
                    <bdi dir="ltr">{place}</bdi>
                  </span>
                )}
                {site && (
                  <span
                    data-slot="link-preview-site-name"
                    // The address is never cut. Where there is no room beside it, the name goes to a line of
                    // its own, which has no height and so isn't seen.
                    className={cn("min-w-0 flex-1", place && "h-0 basis-[5em]")}
                  >
                    <span data-slot="link-preview-site-text" className="block truncate">
                      {place && <span aria-hidden="true">· </span>}
                      <bdi>{site}</bdi>
                    </span>
                  </span>
                )}
              </span>
            </span>
          )}
          <div
            data-slot="link-preview-lines"
            className={cn("wrap-anywhere", textClasses({ lines: lines + 1 }))}
            style={textLines(lines + 1) as CSSProperties | undefined}
          >
            {safe ? (
              <LinkOverlay {...link} className="block font-medium">
                <bdi dir={nameDir}>{name}</bdi>
              </LinkOverlay>
            ) : (
              <span data-slot="link-preview-title" className="block font-medium">
                <bdi dir={nameDir}>{name}</bdi>
              </span>
            )}
            {description && lines > 0 && (
              <span data-slot="link-preview-description" className="block text-muted-foreground">
                <bdi>{description}</bdi>
              </span>
            )}
          </div>
        </Words>
        {layout === "row" && picture}
      </>
    );
  }

  return (
    <LinkArea
      ref={ref}
      render={render ?? (inline ? <span /> : undefined)}
      lift={hasBox && status === "ready" && safe !== null}
      data-slot="link-preview"
      data-layout={layout}
      data-size={size}
      data-status={status}
      className={cn(
        hasBox && boxClasses(layout, size, surface),
        failed && !inline && ["flex min-w-0 items-center gap-1", texts[size]],
        className,
      )}
      {...props}
    >
      {content}
      {onRemove && !inline && (
        <IconButton
          size="xs"
          variant="outline"
          label={labels.remove(name)}
          onClick={onRemove}
          data-slot="link-preview-remove"
          className={cn("print:hidden", hasBox && "absolute end-2 top-2")}
        >
          <XIcon />
        </IconButton>
      )}
    </LinkArea>
  );
});
