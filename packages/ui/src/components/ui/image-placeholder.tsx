import { cn } from "cn";
import {
  AudioLinesIcon,
  FileTextIcon,
  ImageIcon,
  type LucideIcon,
  MapIcon,
  PackageIcon,
  PlayIcon,
  UserIcon,
} from "lucide-react";
import { Children, type ForwardedRef, forwardRef, type ReactNode } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";

export interface ImagePlaceholderOwnProps {
  /** What is missing, which picks the drawing in the middle. Default `"image"`. */
  kind?: "image" | "person" | "product" | "video" | "audio" | "file" | "map" | undefined;
  /** Its surface: grey, a wash of the theme's lights, or only a dashed line around it. Default `"muted"`. */
  tone?: "muted" | "brand" | "outline" | undefined;
  /** The size of the drawing, 24, 40 or 64px, and of the caption. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /**
   * Width divided by height, or a name for it: 1, 16 / 9, 3 / 4 and 21 / 9. A height from a class wins.
   * Without it the box fills its parent.
   */
  ratio?: number | "square" | "video" | "portrait" | "wide" | undefined;
}

/** A named box is one picture to a screen reader, which never reaches what is inside: so one or the other. */
type LabelOrChildren =
  | {
      /**
       * Says it to a screen reader, such as "No picture of this product yet". Without it the box is
       * decoration. Not together with children, which a screen reader could no longer reach.
       */
      label?: string | undefined;
      children?: never | undefined;
    }
  | {
      label?: never | undefined;
      /** A caption, held to two lines, or a Button such as "Add a picture". */
      children?: ReactNode | undefined;
    };

export type ImagePlaceholderProps = ImagePlaceholderOwnProps &
  LabelOrChildren &
  Omit<PartProps<"div">, "children">;

const drawings: Record<NonNullable<ImagePlaceholderOwnProps["kind"]>, LucideIcon> = {
  image: ImageIcon,
  person: UserIcon,
  product: PackageIcon,
  video: PlayIcon,
  audio: AudioLinesIcon,
  file: FileTextIcon,
  map: MapIcon,
};

const toneClasses = {
  muted: "bg-muted",
  brand:
    "bg-[linear-gradient(135deg,color-mix(in_oklab,var(--glow-1,--theme(--color-primary))_calc(12%_+_12%_*_var(--glow-dark,0)),--theme(--color-card)),color-mix(in_oklab,var(--glow-2,--theme(--color-primary))_calc(14%_+_8%_*_var(--glow-dark,0)),--theme(--color-card)))]",
  outline: "border border-dashed border-input",
} as const;

const ratioClasses = {
  square: "aspect-square",
  video: "aspect-video",
  portrait: "aspect-3/4",
  wide: "aspect-21/9",
} as const;

/** The strokes are set against the drawing's size, so that a line is about 1.5px wide in all three. */
const sizeClasses = {
  sm: { box: "gap-1.5", drawing: "w-6 stroke-[1.5]", caption: "text-xs" },
  md: { box: "gap-2", drawing: "w-10 stroke-1", caption: "text-sm" },
  lg: { box: "gap-3", drawing: "w-16 stroke-[0.65]", caption: "text-base" },
} as const;

/**
 * What stands where a picture is missing, still to come or not allowed. It is drawn in place, so it
 * needs no request and can't fail itself.
 */
export const ImagePlaceholder = forwardRef<HTMLDivElement, ImagePlaceholderProps>(
  function ImagePlaceholder(
    { kind = "image", tone = "muted", size = "md", ratio, label, children, ...props },
    ref,
  ) {
    const Drawing = drawings[kind];
    const classes = sizeClasses[size];
    const isNumber = typeof ratio === "number";
    // Also none for the "" that `{name && …}` leaves: its gap would push the drawing off the middle.
    const hasCaption = Children.toArray(children).some((child) => child !== "");
    return usePart(
      "div",
      "image-placeholder",
      cn(
        "@container flex min-w-0 flex-col items-center justify-center rounded-(--glowyx-image-placeholder-radius,var(--glowyx-radius-media,--theme(--radius-xl))) text-muted-foreground",
        // A fill is lost in forced colours and on paper: a line shows the box there.
        "forced-colors:border print:border print:border-border print:bg-none print:bg-transparent",
        classes.box,
        toneClasses[tone],
        ratio === undefined ? "size-full" : "w-full",
        ratio !== undefined && !isNumber && ratioClasses[ratio],
      ),
      {
        ...props,
        children: (
          <>
            <Drawing
              data-slot="image-placeholder-drawing"
              aria-hidden="true"
              className={cn(
                // In a box smaller than the drawing it shrinks, and in one the size of a letter it goes.
                "aspect-square h-auto min-h-0 max-w-3/5 shrink @max-[20px]:hidden",
                classes.drawing,
              )}
            />
            {hasCaption && (
              <div
                data-slot="image-placeholder-caption"
                className={cn(
                  "wrap-break-word line-clamp-2 max-w-full shrink-0 px-4 text-center @max-[96px]:px-1.5 @max-[48px]:hidden",
                  // Something to press is never cut off, however small the box.
                  "has-[a,button,input,select,textarea]:flex has-[a,button,input,select,textarea]:flex-col has-[a,button,input,select,textarea]:items-center has-[a,button,input,select,textarea]:gap-3 has-[a,button,input,select,textarea]:overflow-visible @max-[48px]:has-[a,button,input,select,textarea]:px-0",
                  classes.caption,
                )}
              >
                {children}
              </div>
            )}
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
      {
        "data-kind": kind,
        "data-tone": tone,
        "data-size": size,
        ...(label && { role: "img", "aria-label": label }),
        // A ratio of 0 or less isn't one: the browser drops it.
        ...(isNumber && { style: { aspectRatio: ratio } }),
      },
    );
  },
);
