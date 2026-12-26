import { cn } from "cn";
import {
  Link,
  List,
  ListItem,
  Section,
  SectionDescription,
  SectionHeader,
  SectionItemTitle,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import { ArrowRightIcon } from "lucide-react";
import type { ReactNode } from "react";
import { type FeatureRow, rows as ourRows, text } from "./features-rows-data";

export interface FeaturesRowsProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  /** Two to five. */
  rows?: readonly FeatureRow[];
  /** `connected` leads a line from row to row, for steps that follow each other. */
  look?: "plain" | "connected";
}

/** The grounds behind the pictures, in turn: the three lights of the theme, thinned. */
const grounds = [
  "bg-[color-mix(in_oklab,var(--glow-1,var(--primary))_10%,var(--background))]",
  "bg-[color-mix(in_oklab,var(--glow-2,var(--primary))_12%,var(--background))]",
  "bg-[color-mix(in_oklab,var(--glow-3,var(--primary))_16%,var(--background))]",
];

function Words({ row, wide }: { row: FeatureRow; wide: boolean }) {
  return (
    <div className={cn("min-w-0", wide && "mx-auto max-w-3xl text-center")}>
      <p className="mb-3 font-semibold text-primary text-sm">{row.label}</p>
      <SectionItemTitle size="lg">{row.title}</SectionItemTitle>
      <p className="mt-4 text-pretty text-muted-foreground">{row.description}</p>
      {row.points && (
        <List
          marker="check"
          tone="primary"
          size="sm"
          spacing="roomy"
          className={cn("mt-6", wide && "mx-auto w-fit max-w-full text-start")}
        >
          {row.points.map((point) => (
            <ListItem key={point} markerLabel="">
              {point}
            </ListItem>
          ))}
        </List>
      )}
      {row.link && (
        <Link
          href={row.link.href}
          standalone
          variant="quiet"
          icon={<ArrowRightIcon className="rtl:-scale-x-100" />}
          className="mt-6 font-medium"
        >
          {row.link.label}
        </Link>
      )}
    </div>
  );
}

/**
 * The line from row to row. On a wide page it goes down between the words and the picture, and across to the other
 * side below them: each row draws its own piece, from the middle of the page to the middle of the page.
 */
function Path({ mirrored, first, last }: { mirrored: boolean; first: boolean; last: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute border-border",
        "after:absolute after:size-2.5 after:-translate-y-1/2 after:rounded-full after:bg-primary after:ring-6 after:ring-(--glowyx-section-ground) @max-2xl:after:hidden",
        // On a phone a short piece between two rows.
        "-top-12 start-1/2 h-8 border-s",
        first && "@max-2xl:hidden",
        "@2xl:-inset-y-10 @2xl:h-auto @2xl:after:-start-1.5 @2xl:after:top-1/2",
        // The hairline at its end lies on the one with which the next piece begins.
        "@5xl:-top-12 @5xl:-bottom-[calc(3rem+1px)] @5xl:border-y",
        mirrored
          ? "@5xl:start-[calc(100%*5/12-1rem)] @5xl:end-1/2 @5xl:rounded-s-3xl"
          : "@5xl:start-1/2 @5xl:end-[calc(100%*5/12-1rem)] @5xl:rounded-e-3xl @5xl:border-s-0 @5xl:border-e @5xl:after:start-auto @5xl:after:-end-1.5",
        // The first and the last end level with their row, and the point stays in the row's middle.
        first &&
          "@2xl:top-0 @2xl:after:top-[calc(50%-1.25rem)] @5xl:top-0 @5xl:rounded-t-none @5xl:border-t-0 @5xl:after:top-[calc(50%-1.5rem)]",
        last &&
          "@2xl:bottom-0 @2xl:after:top-[calc(50%+1.25rem)] @5xl:bottom-0 @5xl:rounded-b-none @5xl:border-b-0 @5xl:after:top-[calc(50%+1.5rem)]",
      )}
    />
  );
}

/** Features in depth, one row each. On a wide page the pictures change sides. */
export function FeaturesRows({
  title = text.title,
  description = text.description,
  rows = ourRows,
  look = "plain",
  ...props
}: FeaturesRowsProps) {
  const connected = look === "connected";
  /** The sides change from picture to picture: a row without one doesn't count. */
  const picturesBefore = (index: number) =>
    rows.slice(0, index).filter(({ picture }) => picture).length;
  return (
    <Section {...props}>
      {/* The line of `connected` comes down from the middle of the page. */}
      <SectionHeader align={connected ? "center" : "start"}>
        <SectionTitle>{title}</SectionTitle>
        {description && <SectionDescription>{description}</SectionDescription>}
      </SectionHeader>
      <div className="grid grid-cols-1 gap-16 @2xl:gap-20 @5xl:gap-24">
        {rows.map((row, index) => {
          const [first, last] = [index === 0, index === rows.length - 1];
          if (!row.picture)
            return (
              <div
                key={row.label}
                className={cn(
                  "relative",
                  // The line comes down to the words, and goes on below them.
                  connected &&
                    "before:absolute before:start-1/2 before:-top-12 before:h-8 before:border-border before:border-s after:absolute after:start-1/2 after:-bottom-12 after:h-8 after:border-border after:border-s @max-2xl:after:hidden",
                  first && "before:hidden",
                  last && "after:hidden",
                )}
              >
                <Words row={row} wide />
              </div>
            );
          const mirrored = picturesBefore(index) % 2 === 1;
          return (
            // The words come first in the source, and on a phone. Only the grid changes the sides.
            <div
              key={row.label}
              className="relative grid grid-cols-1 items-center gap-7 @2xl:grid-cols-2 @2xl:gap-12 @5xl:grid-cols-12"
            >
              {connected && <Path mirrored={mirrored} first={first} last={last} />}
              <div
                className={cn(
                  "@5xl:col-span-5",
                  mirrored ? "@5xl:pe-6" : "@5xl:order-last @5xl:ps-6",
                )}
              >
                <Words row={row} wide={false} />
              </div>
              <div
                className={cn(
                  "min-w-0 overflow-hidden rounded-2xl ps-6 pt-6 @5xl:col-span-7 @5xl:pt-12",
                  mirrored ? "@5xl:ps-12" : "@5xl:ps-0 @5xl:pe-12",
                  grounds[index % grounds.length],
                )}
              >
                {/* The screen runs out of its ground on the outer side and below, as one looked at from near. */}
                <div
                  className={cn(
                    "overflow-hidden rounded-ss-xl border-border border-s border-t bg-card shadow-black/5 shadow-xl",
                    !mirrored &&
                      "@5xl:rounded-ss-none @5xl:rounded-se-xl @5xl:border-s-0 @5xl:border-e",
                  )}
                >
                  {row.picture}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Section>
  );
}
