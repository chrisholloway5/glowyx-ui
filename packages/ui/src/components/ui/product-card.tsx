"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  createContext,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useContext,
  useId,
  useState,
} from "react";
import type { ImageStatus } from "../../hooks/use-image-status.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { Image, type ImageProps } from "./image.js";
import { ImagePlaceholder } from "./image-placeholder.js";
import { LinkArea, LinkOverlay, type LinkOverlayProps } from "./link-overlay.js";
import { Skeleton } from "./skeleton.js";

interface Look {
  /**
   * The picture above the text, or beside it. `"auto"` goes by the card's own width: beside it from
   * 320px. Default `"vertical"`.
   */
  orientation?: "vertical" | "horizontal" | "auto" | undefined;
  /** No frame, a border, or a border with a shadow. Default `"plain"`. */
  variant?: "plain" | "outlined" | "elevated" | undefined;
  /** The text of the name, 13, 14 or 16px, and the room around it. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
}

type Settled<Props> = { [Name in keyof Props]-?: NonNullable<Props[Name]> };

const CardContext = createContext<
  Settled<Look> & {
    titleId: string | undefined;
    /** Whether somebody with a mouse or the keyboard has come to the card. */
    visited: boolean;
  }
>({ orientation: "vertical", variant: "plain", size: "md", titleId: undefined, visited: false });

const FitContext = createContext<"cover" | "contain">("cover");

const rootClasses =
  "group/product-card flex w-full min-w-0 flex-col rounded-(--glowyx-product-card-radius,--theme(--radius-xl)) text-sm";

const variantClasses = {
  plain: "",
  outlined: "border border-border bg-card text-card-foreground",
  elevated:
    "border border-border bg-card text-card-foreground shadow-[0_0.25rem_1rem_-0.25rem_color-mix(in_oklab,--theme(--color-foreground)_calc(16%-16%*var(--glow-dark,0)),transparent)]",
} as const;

const sizeClasses = {
  sm: "[--product-card-pad:var(--glowyx-product-card-pad,0.75rem)] [--product-card-picture:var(--glowyx-product-card-picture-size,5rem)]",
  md: "[--product-card-pad:var(--glowyx-product-card-pad,1rem)] [--product-card-picture:var(--glowyx-product-card-picture-size,7rem)]",
  lg: "[--product-card-pad:var(--glowyx-product-card-pad,1.25rem)] [--product-card-picture:var(--glowyx-product-card-picture-size,9rem)]",
} as const;

/** Places by name, so that the picture can come last in the document and first on the page. */
const layoutClasses = {
  vertical: "grid-cols-1 grid-rows-[auto_1fr_auto] [grid-template-areas:'media'_'body'_'footer']",
  horizontal:
    "grid-cols-[min(var(--product-card-picture),34%)_minmax(0,1fr)] grid-rows-[1fr_auto] [grid-template-areas:'media_body'_'media_footer']",
  auto: "grid-cols-1 grid-rows-[auto_1fr_auto] [grid-template-areas:'media'_'body'_'footer'] @xs:grid-cols-[min(var(--product-card-picture),34%)_minmax(0,1fr)] @xs:grid-rows-[1fr_auto] @xs:[grid-template-areas:'media_body'_'media_footer']",
} as const;

/** The room inside a frame. A picture above the text runs to its edges. */
const framedClasses = {
  vertical: "pb-(--product-card-pad)",
  horizontal: "p-(--product-card-pad)",
  auto: "pb-(--product-card-pad) @xs:p-(--product-card-pad)",
} as const;

/** The grid is an element of its own: a box can't ask for its own width. */
function Layout({ children }: { children: ReactNode }) {
  const { orientation, variant } = useContext(CardContext);
  return (
    <div
      data-slot="product-card-layout"
      className={cn(
        // Without a picture there is no column for one.
        "grid min-w-0 grow not-has-[>[data-slot=product-card-media]]:[--product-card-picture:0px]",
        layoutClasses[orientation],
        variant !== "plain" && framedClasses[orientation],
      )}
    >
      {children}
    </div>
  );
}

export type ProductCardOwnProps = Look;

export type ProductCardProps = ProductCardOwnProps & PartProps<"article">;

/**
 * One product in a list. It is an `article` named by its title; in a list pass `render={<li />}`. It
 * knows nothing of prices or stock: it lays out the parts you put in.
 */
export const ProductCard = forwardRef<HTMLElement, ProductCardProps>(function ProductCard(
  {
    orientation = "vertical",
    variant = "plain",
    size = "md",
    render,
    className,
    onPointerEnter,
    onFocus,
    children,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const [visited, setVisited] = useState(false);
  return (
    <LinkArea
      ref={ref}
      lift={variant !== "plain"}
      // An item of a list has no name of its own.
      aria-labelledby={render || props["aria-label"] ? undefined : titleId}
      data-orientation={orientation}
      data-variant={variant}
      data-size={size}
      {...props}
      data-slot="product-card"
      render={render ?? <article />}
      className={cn(
        rootClasses,
        orientation === "auto" && "@container",
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        if (event.pointerType !== "touch") setVisited(true);
      }}
      onFocus={(event) => {
        onFocus?.(event);
        // A tap gives the focus too, and on a phone nothing would show what it loads.
        const view = event.currentTarget.ownerDocument.defaultView;
        if (view?.matchMedia?.("(hover: hover)").matches) setVisited(true);
      }}
    >
      <CardContext.Provider value={{ orientation, variant, size, titleId, visited }}>
        <Layout>{children}</Layout>
      </CardContext.Provider>
    </LinkArea>
  );
});

export interface ProductCardMediaOwnProps {
  /** Width divided by height, the same for all cards of a list. Default `4 / 5`. */
  ratio?: number | undefined;
  /**
   * `"contain"` shows the whole picture on a light ground, as fits goods that are cut out or stand on
   * white. Default `"cover"`.
   */
  fit?: "cover" | "contain" | undefined;
  /** Steps the picture back, for what is sold out. The text keeps its contrast. Default `false`. */
  dimmed?: boolean | undefined;
}

export type ProductCardMediaProps = ProductCardMediaOwnProps & PartProps<"div">;

const mediaClasses = {
  vertical: "w-full",
  horizontal: "w-full self-start rounded-md",
  auto: "w-full @xs:self-start @xs:rounded-md",
} as const;

/** Light in dark mode too, or the shadows and the white of a cut-out would stand out. */
const lightGround = "bg-[color-mix(in_oklab,var(--muted),white_calc(var(--glow-dark,0)*78%))]";

/** The picture's place, which it has from the start. Write it last: a name is heard before a picture. */
export const ProductCardMedia = forwardRef<HTMLDivElement, ProductCardMediaProps>(
  function ProductCardMedia({ ratio = 4 / 5, fit = "cover", dimmed = false, ...props }, ref) {
    const { orientation, variant } = useContext(CardContext);
    const element = usePart(
      "div",
      "product-card-media",
      cn(
        "relative aspect-(--glowyx-product-card-ratio) overflow-hidden [grid-area:media]",
        fit === "contain" ? lightGround : "bg-muted",
        // The corners of the frame, less its line.
        variant === "plain"
          ? "rounded-(--glowyx-product-card-radius,--theme(--radius-xl))"
          : "rounded-t-[calc(var(--glowyx-product-card-radius,var(--radius)*1.25)-1px)]",
        mediaClasses[orientation],
        "[&>:not([data-slot=product-card-badges])]:transition-[scale,opacity] [&>:not([data-slot=product-card-badges])]:duration-300 motion-reduce:[&>:not([data-slot=product-card-badges])]:transition-none",
        "motion-safe:group-has-[[data-slot=link-overlay]]/product-card:group-hover/product-card:[&>:not([data-slot=product-card-badges])]:scale-103",
        dimmed &&
          "[&>:not([data-slot=product-card-badges])]:opacity-50 [&>:not([data-slot=product-card-badges])]:grayscale",
      ),
      {
        ...props,
        style: { "--glowyx-product-card-ratio": ratio, ...props.style } as CSSProperties,
      },
      ref as ForwardedRef<HTMLElement>,
      { "data-fit": fit, "data-dimmed": dimmed ? "" : undefined },
    );
    return <FitContext.Provider value={fit}>{element}</FitContext.Provider>;
  },
);

export interface ProductCardImageOwnProps {
  /** The address of the picture. Without one, or when it can't be loaded, a quiet drawing shows. */
  src?: string | null | undefined;
  /** What the picture adds to the name, such as "worn with a belt". Default `""`. */
  alt?: string | undefined;
  /**
   * A second view, shown under a mouse and while the link has the focus. It isn't asked for before
   * that, and never by a phone.
   */
  hoverSrc?: string | undefined;
}

export type ProductCardImageProps = ProductCardImageOwnProps &
  Omit<ImageProps, keyof ProductCardImageOwnProps | "ratio" | "shape" | "frame" | "fit">;

/** The picture, and a second one on top of it. It takes the other props of Image. */
export const ProductCardImage = forwardRef<HTMLImageElement, ProductCardImageProps>(
  function ProductCardImage(
    { src, alt = "", hoverSrc, className, imageClassName, onStatusChange, ...props },
    ref,
  ) {
    const { visited, size, orientation } = useContext(CardContext);
    const fit = useContext(FitContext);
    const [second, setSecond] = useState<{ src: string; status: ImageStatus }>();
    const isThere = second?.src === hoverSrc && second?.status === "loaded";
    const shared = {
      ...props,
      shape: "square",
      fit,
      // White behind a cut-out becomes the ground.
      imageClassName: cn(fit === "contain" && "p-[8%] mix-blend-multiply", imageClassName),
    } as const;
    // These are the first picture's own, and a srcSet or a darkSrc would win over hoverSrc.
    // eslint-disable-next-line -- they are only kept out of the rest
    const { id: _, srcSet: __, darkSrc: ___, fallbackSrc: ____, ...secondProps } = shared;
    return (
      <span
        data-slot="product-card-image"
        // Its own ground and layer: while it grows it is a layer anyway, and then a cut-out would
        // have nothing to blend with.
        className={cn("absolute inset-0 isolate block", fit === "contain" && lightGround)}
      >
        <Image
          ref={ref}
          src={src}
          alt={alt}
          fallback={
            <ImagePlaceholder
              render={<span />}
              kind="product"
              size={size === "sm" || orientation === "horizontal" ? "sm" : "md"}
              className="size-full rounded-none"
            />
          }
          onStatusChange={onStatusChange}
          {...shared}
          className={cn("size-full", className)}
        />
        {hoverSrc && visited && (
          <span
            data-slot="product-card-second"
            aria-hidden="true"
            className={cn(
              "absolute inset-0 block opacity-0 transition-opacity duration-200 motion-reduce:transition-none",
              fit === "contain" && ["isolate", lightGround],
              // Not before it is there: the first one stays until then, and for good if it is broken.
              isThere &&
                "group-hover/product-card:opacity-100 group-has-[[data-slot=link-overlay]:focus-visible]/product-card:opacity-100",
            )}
          >
            <Image
              {...secondProps}
              src={hoverSrc}
              alt=""
              loading="eager"
              placeholder="none"
              className={cn("size-full", className)}
              onStatusChange={(status) => setSecond({ src: hoverSrc, status })}
            />
          </span>
        )}
      </span>
    );
  },
);

export type ProductCardBadgesProps = PartProps<"div">;

/** One or two short words in a corner of the picture. Goes inside `ProductCardMedia`. */
export const ProductCardBadges = forwardRef<HTMLDivElement, ProductCardBadgesProps>(
  function ProductCardBadges(props, ref) {
    return usePart(
      "div",
      "product-card-badges",
      cn(
        // A press on one is a press on the card.
        "pointer-events-none absolute start-2 top-2 z-1 flex max-w-[calc(100%-1rem)] flex-wrap gap-1",
        // They make room for a button in the other corner, and change sides for one in theirs.
        "group-has-[[data-slot=product-card-action]]/product-card:max-w-[calc(100%-4rem)]",
        "group-has-[[data-slot=product-card-action][data-align=start]]/product-card:start-auto group-has-[[data-slot=product-card-action][data-align=start]]/product-card:end-2",
      ),
      props,
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

export interface ProductCardActionOwnProps {
  /** The upper corner of the card it stands in. Default `"end"`. */
  align?: "start" | "end" | undefined;
  /**
   * Shows it only under a mouse and with the focus in the card. Where nothing can hover it always
   * shows, and so does a button that is pressed, such as a heart that is full. Default `false`.
   */
  onDemand?: boolean | undefined;
}

export type ProductCardActionProps = ProductCardActionOwnProps & PartProps<"div">;

const actionPlace = {
  start: {
    // On the picture, whose corner is further in where the frame has room around it.
    plain: "start-2 top-2",
    framed: {
      vertical: "start-2 top-2",
      horizontal:
        "start-[calc(var(--product-card-pad)+0.25rem)] top-[calc(var(--product-card-pad)+0.25rem)]",
      auto: "start-2 top-2 @xs:start-[calc(var(--product-card-pad)+0.25rem)] @xs:top-[calc(var(--product-card-pad)+0.25rem)]",
    },
  },
  end: {
    plain: {
      vertical: "end-2 top-2",
      horizontal: "end-0 top-0",
      auto: "end-2 top-2 @xs:end-0 @xs:top-0",
    },
    framed: "end-2 top-2",
  },
} as const;

/** A button in a corner of the card, such as a Wishlist Button. A child of the card, not of the picture. */
export const ProductCardAction = forwardRef<HTMLDivElement, ProductCardActionProps>(
  function ProductCardAction({ align = "end", onDemand = false, ...props }, ref) {
    const { orientation, variant } = useContext(CardContext);
    const place = actionPlace[align][variant === "plain" ? "plain" : "framed"];
    return usePart(
      "div",
      "product-card-action",
      cn(
        // Above the link's surface as a whole: half seen it is a layer, and its button's own place
        // above counts for nothing then.
        "absolute z-2 flex",
        typeof place === "string" ? place : place[orientation],
        onDemand && [
          "transition-opacity duration-150 motion-reduce:transition-none",
          "[@media(hover:hover)]:[&:not(:has([aria-pressed=true],[aria-busy=true],[data-popup-open]))]:opacity-0",
          "[@media(hover:hover)]:group-hover/product-card:opacity-100! [@media(hover:hover)]:group-focus-within/product-card:opacity-100!",
        ],
      ),
      props,
      ref as ForwardedRef<HTMLElement>,
      { "data-align": align, "data-on-demand": onDemand ? "" : undefined },
    );
  },
);

const bodyClasses = {
  plain: {
    vertical: "pt-3",
    horizontal: "ps-(--product-card-pad)",
    auto: "pt-3 @xs:ps-(--product-card-pad) @xs:pt-0",
  },
  framed: {
    vertical: "px-(--product-card-pad) pt-(--product-card-pad)",
    horizontal: "ps-(--product-card-pad)",
    auto: "px-(--product-card-pad) pt-(--product-card-pad) @xs:pe-0 @xs:pt-0",
  },
} as const;

/** Beside the picture, the name ends before a button in the card's corner. */
const actionRoom = {
  vertical: "",
  horizontal: "group-has-[[data-slot=product-card-action][data-align=end]]/product-card:pe-11",
  auto: "@xs:group-has-[[data-slot=product-card-action][data-align=end]]/product-card:pe-11",
} as const;

export type ProductCardBodyProps = PartProps<"div">;

/** Holds the title and what is known about the product. */
export const ProductCardBody = forwardRef<HTMLDivElement, ProductCardBodyProps>(
  function ProductCardBody(props, ref) {
    const { orientation, variant } = useContext(CardContext);
    return usePart(
      "div",
      "product-card-body",
      cn(
        "flex min-w-0 flex-col gap-1 [grid-area:body]",
        bodyClasses[variant === "plain" ? "plain" : "framed"][orientation],
      ),
      props,
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

const titleSizes = {
  sm: "min-h-5 text-[0.8125rem]/5",
  md: "min-h-5 text-sm/5",
  lg: "min-h-6 text-base/6",
} as const;

export interface ProductCardTitleOwnProps {
  /** Which heading it is, for the outline of your page. Default `3`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** Classes for the heading. */
  className?: string | undefined;
}

/** What isn't named above goes to the link, the ref too. */
export type ProductCardTitleProps = ProductCardTitleOwnProps &
  Omit<LinkOverlayProps, keyof ProductCardTitleOwnProps>;

/**
 * The name of the product, and the one link of the card, which covers all of it. Two lines at most are
 * drawn; the link has the whole name. Pass `href`, or your router's link in `render`; without either it
 * is only the name.
 */
export const ProductCardTitle = forwardRef<HTMLElement, ProductCardTitleProps>(
  function ProductCardTitle({ headingLevel = 3, className, ...props }, ref) {
    const { titleId, size, orientation } = useContext(CardContext);
    const Heading = `h${headingLevel}` as const;
    return (
      <Heading
        id={titleId}
        data-slot="product-card-title"
        className={cn(
          "line-clamp-2 font-medium wrap-break-word",
          titleSizes[size],
          actionRoom[orientation],
          className,
        )}
      >
        {props.href == null && !props.render ? (
          props.children
        ) : (
          <LinkOverlay ref={ref} {...props} />
        )}
      </Heading>
    );
  },
);

export type ProductCardMetaProps = PartProps<"div">;

/** A quiet line: a brand, a rating, the colours it comes in. Use it more than once for more lines. */
export const ProductCardMeta = forwardRef<HTMLDivElement, ProductCardMetaProps>(
  function ProductCardMeta(props, ref) {
    return usePart(
      "div",
      "product-card-meta",
      "flex min-h-5 min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground text-xs wrap-anywhere",
      props,
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

const footerClasses = {
  plain: {
    vertical: "",
    horizontal: "ps-(--product-card-pad)",
    auto: "@xs:ps-(--product-card-pad)",
  },
  framed: {
    vertical: "px-(--product-card-pad)",
    horizontal: "ps-(--product-card-pad)",
    auto: "px-(--product-card-pad) @xs:pe-0",
  },
} as const;

export type ProductCardFooterProps = PartProps<"div">;

/** The price and the button. It stands at the bottom of the card, so those of a row line up. */
export const ProductCardFooter = forwardRef<HTMLDivElement, ProductCardFooterProps>(
  function ProductCardFooter(props, ref) {
    const { orientation, variant, size } = useContext(CardContext);
    return usePart(
      "div",
      "product-card-footer",
      cn(
        "mt-2 flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 [grid-area:footer]",
        // As high as a small button, so that a card without one is no lower.
        size === "lg" ? "min-h-10" : "min-h-8",
        footerClasses[variant === "plain" ? "plain" : "framed"][orientation],
      ),
      props,
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

export interface ProductCardSkeletonOwnProps extends Look, Pick<ProductCardMediaOwnProps, "ratio"> {
  /** How many lines of text your cards have between the picture and the price. Default `1`. */
  lines?: number | undefined;
}

export type ProductCardSkeletonProps = ProductCardSkeletonOwnProps &
  Omit<PartProps<"div">, "children">;

/** A card that is still to come, in the same size. Hidden from screen readers. */
export const ProductCardSkeleton = forwardRef<HTMLDivElement, ProductCardSkeletonProps>(
  function ProductCardSkeleton(
    { orientation = "vertical", variant = "plain", size = "md", ratio, lines = 1, ...props },
    ref,
  ) {
    const others = Array.from({ length: lines - 1 }, (_, i) => i);
    const element = usePart(
      "div",
      "product-card-skeleton",
      cn(
        rootClasses,
        orientation === "auto" && "@container",
        variantClasses[variant],
        sizeClasses[size],
      ),
      {
        ...props,
        children: (
          <Layout>
            <ProductCardMedia ratio={ratio} className="bg-transparent">
              <Skeleton className="size-full rounded-none" />
            </ProductCardMedia>
            <ProductCardBody>
              <div
                data-slot="product-card-line"
                className={cn("flex items-center", titleSizes[size])}
              >
                <Skeleton className="h-3.5 w-4/5" />
              </div>
              {others.map((line) => (
                <ProductCardMeta key={line}>
                  <Skeleton className="h-3 w-1/2" />
                </ProductCardMeta>
              ))}
            </ProductCardBody>
            <ProductCardFooter>
              <Skeleton className="h-4 w-16" />
            </ProductCardFooter>
          </Layout>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
      { "aria-hidden": true, "data-orientation": orientation, "data-size": size },
    );
    return (
      <CardContext.Provider
        value={{ orientation, variant, size, titleId: undefined, visited: false }}
      >
        {element}
      </CardContext.Provider>
    );
  },
);
