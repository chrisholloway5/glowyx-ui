import { type PictureName, pictures } from "@/content/pictures";
import { addressOf } from "@/content/site";

/** The parts of a screen that there are, each with the width and the height of its files. */
const views = {
  whole: [1344, 1008],
  /** Large enough to be read on a phone, and at half the width of a page. */
  detail: [1080, 810],
  /** For the frame at the top of the first page. Only the board has it. */
  wide: [1960, 1120],
} as const;
type View = keyof typeof views;

export interface ProductPictureProps {
  name: PictureName;
  /** Below 42rem everything but `detail` gives way to that. */
  view?: View;
  /** What it shows. Empty where a frame around it says so. */
  alt?: string;
}

/**
 * A screen of the product, by day and by night: of its files the browser loads the one that is seen. All sizes
 * are known before, so nothing moves when it arrives.
 */
export function ProductPicture({
  name,
  view = "whole",
  alt = pictures[name],
}: ProductPictureProps) {
  const draw = (mode: "light" | "dark") => {
    const file = (each: View) =>
      addressOf(`/product/${name}${each === "whole" ? "" : `-${each}`}-${mode}.avif`);
    const [width, height] = views[view];
    const [narrow, low] = views.detail;
    return (
      <picture>
        {view !== "detail" && (
          <source media="(width < 42rem)" srcSet={file("detail")} width={narrow} height={low} />
        )}
        <img
          src={file(view)}
          width={width}
          height={height}
          alt={alt}
          // The one of the other mode isn't loaded as long as it is hidden.
          loading="lazy"
          decoding="async"
          className="block h-auto w-full bg-muted"
        />
      </picture>
    );
  };
  return (
    <>
      <div className="dark:hidden">{draw("light")}</div>
      <div className="hidden dark:block">{draw("dark")}</div>
    </>
  );
}
