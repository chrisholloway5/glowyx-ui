import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  type ForwardedRef,
  forwardRef,
  lazy,
  memo,
  Suspense,
} from "react";
import type { GoodPicture } from "./sample-goods.js";
import type { Picture } from "./sample-pictures.js";

export interface ShopPictureOwnProps {
  /**
   * A photograph, a scene of Sample Pictures or a view of a Sample Good. `picture.src`, `picture.scene`
   * and `picture.good` tell them apart.
   */
  picture: (Picture & { good?: undefined }) | GoodPicture;
  /**
   * Fills the box and is cut at the edges, or is shown whole. `stand` is the thing alone at the foot of
   * the box, for goods on a shelf: a photograph has to be cut out itself, with a clear ground. A scene
   * has no edge to lose and fills its box in all three. Default `cover`.
   */
  fit?: "cover" | "contain" | "stand" | undefined;
  /** Default: the picture's own. `""` hides it, where the text beside it says the same. */
  alt?: string | undefined;
}

export type ShopPictureProps = Omit<
  ComponentPropsWithoutRef<"img">,
  "src" | "width" | "height" | "children" | "color" | "alt"
> &
  ShopPictureOwnProps;

/** What only a photograph has. */
const ofImages = [
  "crossOrigin",
  "decoding",
  "fetchPriority",
  "loading",
  "referrerPolicy",
  "sizes",
  "srcSet",
  "useMap",
];

/** Without a network the box stays empty, as with a photograph. */
const Nothing = () => null;

/*
 * The drawings weigh more than most sections, and a shop with photographs of its own needs none of them. So they are
 * fetched where one is drawn. The server of a framework waits for them, so its HTML has them from the start.
 * `renderToString` can't wait: the first page that it makes has the boxes, and the browser draws in them.
 */
const Good = /* @__PURE__ */ lazy(() =>
  import("./sample-goods.js").then(
    ({ SampleGood }) => ({ default: SampleGood }),
    () => ({ default: Nothing as unknown as typeof import("./sample-goods.js").SampleGood }),
  ),
);
const Scene = /* @__PURE__ */ lazy(() =>
  import("./sample-pictures.js").then(
    ({ SamplePicture }) => ({ default: SamplePicture }),
    () => ({ default: Nothing as unknown as typeof import("./sample-pictures.js").SamplePicture }),
  ),
);

type DrawingProps = Omit<ComponentPropsWithoutRef<"svg">, "color"> &
  Pick<ShopPictureOwnProps, "fit"> & {
    alt: string;
    scene: Extract<ShopPictureProps["picture"], { good?: undefined }>["scene"];
    good: GoodPicture["good"] | undefined;
    view: GoodPicture["view"];
    color: GoodPicture["color"];
    svg: ForwardedRef<SVGSVGElement>;
  };

/**
 * A drawing in its box. In a memo, and with the picture in single words: where the part around it is drawn again
 * before the drawings are fetched, React 18 would throw away the server's drawing for props that say the same.
 */
const Drawing = /* @__PURE__ */ memo(function Drawing({
  alt,
  scene,
  good,
  view,
  color,
  fit,
  svg,
  className,
  ...props
}: DrawingProps) {
  const own = { ref: svg, "data-slot": "shop-picture", ...props };
  const drawn = { ...own, label: alt, className: cn("aspect-4/5", className) };
  return (
    <Suspense
      fallback={
        <svg
          {...own}
          {...(alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true })}
          // The box is replaced when the drawing comes. Firefox forgets a press that began on what is gone by then.
          className={cn("pointer-events-none block aspect-4/5 h-full w-full", className)}
        />
      }
    >
      {scene !== undefined ? (
        <Scene {...drawn} scene={scene} />
      ) : good !== undefined ? (
        <Good {...drawn} good={good} view={view} color={color} fit={fit} />
      ) : null}
    </Suspense>
  );
});

/**
 * Draws whichever picture the data has, in the same box: 4 by 5 where nothing gives it a height, and
 * all of a box that has one, so in a card with text it wants a box of its own. When your photographs
 * replace the drawings, only the data changes. `loading`, `sizes` and the like go to a photograph and
 * are left out of a drawing.
 *
 * A photograph is there without JavaScript. A drawing may not be: its box is, with its name.
 */
export const ShopPicture = /* @__PURE__ */ forwardRef<
  HTMLImageElement | SVGSVGElement,
  ShopPictureProps
>(function ShopPicture({ picture, fit = "cover", alt = picture.alt, className, ...props }, ref) {
  if (picture.src !== undefined) {
    return (
      <img
        ref={ref as ForwardedRef<HTMLImageElement>}
        data-slot="shop-picture"
        {...props}
        src={picture.src}
        alt={alt}
        width={picture.width}
        height={picture.height}
        className={cn(
          "block aspect-4/5 h-full w-full",
          fit === "cover" ? "object-cover" : "object-contain",
          fit === "stand" && "object-bottom",
          className,
        )}
      />
    );
  }
  const shared: Record<string, unknown> = { ...props };
  for (const name of ofImages) delete shared[name];
  return (
    <Drawing
      // The handlers and attributes that are left are those of any element.
      {...(shared as Omit<ComponentPropsWithoutRef<"svg">, "color">)}
      svg={ref as ForwardedRef<SVGSVGElement>}
      className={className}
      alt={alt}
      scene={picture.scene}
      good={picture.good}
      view={picture.good && picture.view}
      color={picture.good && picture.color}
      fit={fit}
    />
  );
});
