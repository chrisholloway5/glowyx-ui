import { cn } from "cn";
import {
  Badge,
  buttonVariants,
  ScrollRow,
  ScrollRowItem,
  ScrollRowViewport,
  Section,
  SectionDescription,
  SectionHeader,
  type SectionProps,
  SectionTitle,
  ShopPicture,
} from "glowyx-ui";
import { ArrowRightIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  type Category,
  categories as ourCategories,
  labels as ourLabels,
  more as ourMore,
  text,
} from "./category-tiles-data";

export interface CategoryTilesProps extends Omit<SectionProps, "title" | "children"> {
  /** Pictures in a grid, small round ones in a row that scrolls, or lines with a picture each. */
  look?: "grid" | "row" | "list";
  title?: ReactNode;
  description?: ReactNode;
  categories?: readonly Category[];
  more?: { label: string; href: string } | null;
  labels?: Partial<typeof ourLabels>;
}

type Width = 2 | 3 | 4 | 6;

/**
 * How wide each tile is, in twelfths on a wide page, so that no row ends with a hole: four in a row, and
 * what would be left over goes into wider ones at the start.
 */
function wideSpan(at: number, count: number): Width | 12 {
  if (count < 3) return count === 1 ? 12 : 6;
  if (count % 4 === 0) return 3;
  if (count % 4 === 3) return at < 3 ? 4 : 3;
  if (at < 2) return 6;
  // Five, nine: two, then three, then fours.
  return count % 4 === 1 && at < 5 ? 4 : 3;
}

/** The same on a tablet, in sixths of its width: three in a row, or two. */
function middleSpan(at: number, count: number): Width {
  if (count === 1) return 6;
  if (count % 3 === 0) return 2;
  return at < (count % 3 === 1 ? 4 : 2) ? 3 : 2;
}

// Pictures of one row are equally high, as all of it are equally wide.
const middle = {
  2: "@2xl:@max-5xl:col-span-2 @2xl:@max-5xl:[&_[data-part=picture]]:aspect-square",
  3: "@2xl:@max-5xl:col-span-3 @2xl:@max-5xl:[&_[data-part=picture]]:aspect-4/3",
  4: "",
  6: "@2xl:@max-5xl:col-span-6 @2xl:@max-5xl:[&_[data-part=picture]]:aspect-21/9",
};
const wide = {
  2: "",
  3: "@5xl:col-span-3 @5xl:[&_[data-part=picture]]:aspect-square",
  4: "@5xl:col-span-4 @5xl:[&_[data-part=picture]]:aspect-4/3",
  6: "@5xl:col-span-6 @5xl:[&_[data-part=picture]]:aspect-3/2",
  12: "@5xl:col-span-12 @5xl:[&_[data-part=picture]]:aspect-21/9",
};

const press =
  "group/tile rounded-lg text-foreground no-underline focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:outline-offset-4";

/** The departments of a shop, each a picture with its name. */
export function CategoryTiles({
  look = "grid",
  title = text.title,
  description,
  categories = ourCategories,
  more = ourMore,
  labels: ownLabels,
  ...props
}: CategoryTilesProps) {
  const labels = { ...ourLabels, ...ownLabels };
  if (categories.length === 0) return null;

  const picture = ({ picture }: Category, className: string) => (
    <span data-part="picture" className={cn("block shrink-0 overflow-hidden bg-muted", className)}>
      {picture && (
        <ShopPicture
          picture={picture}
          alt=""
          loading="lazy"
          className="aspect-auto size-full transition-transform duration-300 motion-safe:group-hover/tile:scale-[1.03]"
        />
      )}
    </span>
  );
  const words = ({ name, count, isNew }: Category, className?: string) => (
    <span className={cn("block min-w-0 wrap-anywhere", className)}>
      <span className="font-medium underline-offset-4 group-hover/tile:underline">{name}</span>
      {isNew && (
        <>
          {" "}
          <Badge variant="secondary" className="ms-1 align-middle">
            {labels.isNew}
          </Badge>
        </>
      )}
      {count !== undefined && (
        <>
          {" "}
          <span className="block text-muted-foreground text-sm">{labels.count(count)}</span>
        </>
      )}
    </span>
  );

  return (
    <Section {...props}>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-3 @2xl:mb-10">
        <SectionHeader className="mb-0 min-w-0">
          <SectionTitle size="sm">{title}</SectionTitle>
          {description && <SectionDescription>{description}</SectionDescription>}
        </SectionHeader>
        {more && (
          <a
            href={more.href}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "h-auto min-h-10 min-w-0 max-w-full shrink whitespace-normal wrap-anywhere py-1.5",
            )}
          >
            <span className="min-w-0">{more.label}</span>
          </a>
        )}
      </div>

      {look === "grid" && (
        <ul className="m-0 grid list-none grid-cols-1 gap-x-4 gap-y-8 p-0 @3xs:grid-cols-2 @2xl:grid-cols-6 @2xl:gap-x-6 @5xl:grid-cols-12">
          {categories.map((one, at) => (
            <li
              key={one.href}
              className={cn(
                "min-w-0 [&_[data-part=picture]]:aspect-square",
                // An odd number on a phone begins with one over both columns.
                categories.length % 2 === 1 &&
                  "@3xs:@max-2xl:first:col-span-2 @3xs:@max-2xl:first:[&_[data-part=picture]]:aspect-3/2",
                middle[middleSpan(at, categories.length)],
                wide[wideSpan(at, categories.length)],
              )}
            >
              <a href={one.href} className={cn(press, "block")}>
                {picture(one, "rounded-lg")}
                {words(one, "mt-3")}
              </a>
            </li>
          ))}
        </ul>
      )}

      {look === "row" && (
        <ScrollRow
          // The section around it is the landmark.
          role="group"
          label={typeof title === "string" ? title : text.title}
          previousLabel={labels.previous}
          nextLabel={labels.next}
          arrows="sides"
          itemWidth="7.5rem"
          gap={5}
        >
          <ScrollRowViewport>
            {categories.map((one) => (
              <ScrollRowItem key={one.href}>
                <a href={one.href} className={cn(press, "block text-center")}>
                  {picture(one, "aspect-square rounded-full")}
                  {words(one, "mt-3 text-sm")}
                </a>
              </ScrollRowItem>
            ))}
          </ScrollRowViewport>
        </ScrollRow>
      )}

      {look === "list" && (
        <ul className="m-0 grid list-none grid-cols-1 gap-x-10 p-0 @2xl:grid-cols-2 @5xl:grid-cols-3">
          {categories.map((one) => (
            <li key={one.href} className="min-w-0 border-border border-b">
              <a href={one.href} className={cn(press, "flex items-center gap-4 py-4")}>
                {picture(one, "size-14 rounded-md")}
                {words(one, "grow")}
                <ArrowRightIcon
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground rtl:rotate-180"
                />
              </a>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
