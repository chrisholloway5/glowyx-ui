import { cn } from "cn";
import {
  IconTile,
  Link,
  Section,
  SectionDescription,
  SectionEyebrow,
  SectionHeader,
  SectionItemTitle,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import { ArrowRightIcon } from "lucide-react";
import type { ReactNode } from "react";
import { type GridFeature, features as ourFeatures, text } from "./features-grid-data";

export interface FeaturesGridProps extends Omit<SectionProps, "title" | "children"> {
  /** Where the heading stands: above the features, or `beside` them on a wide page, where it stays in sight. */
  head?: "start" | "center" | "beside";
  /** `lines` has a hairline above each row, and `cards` a card for each feature. */
  look?: "lines" | "cards";
  eyebrow?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  /** Three to nine. Four stand two by two. */
  features?: readonly GridFeature[];
}

/**
 * The first feature of a row draws the hairline above it, over the places of the others: so a last row that
 * isn't full has the whole of it too.
 */
const line = {
  all: "before:absolute before:start-0 before:top-0 before:w-full before:border-border before:border-t @2xl:before:w-[calc(200%+2.5rem)]",
  two: "@2xl:even:before:hidden",
  three:
    "@2xl:@max-5xl:even:before:hidden @5xl:before:w-[calc(300%+5rem)] @5xl:nth-[3n]:before:hidden @5xl:nth-[3n+2]:before:hidden",
};

/** Three to nine short features with an icon each. */
export function FeaturesGrid({
  head = "start",
  look = "lines",
  eyebrow,
  title = text.title,
  description = text.description,
  features = ourFeatures,
  ...props
}: FeaturesGridProps) {
  const beside = head === "beside";
  const cards = look === "cards";
  const three = !beside && features.length !== 4 && features.length > 2;
  const linked = features.some(({ link }) => link);
  return (
    <Section {...props}>
      <div className={cn(beside && "@5xl:grid @5xl:grid-cols-12 @5xl:gap-x-10")}>
        <SectionHeader
          align={head === "center" ? "center" : "start"}
          className={cn(
            beside &&
              "@5xl:sticky @5xl:top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+2rem)] @5xl:col-span-4 @5xl:mb-0 @5xl:self-start",
          )}
        >
          {eyebrow && <SectionEyebrow>{eyebrow}</SectionEyebrow>}
          <SectionTitle>{title}</SectionTitle>
          {description && <SectionDescription>{description}</SectionDescription>}
        </SectionHeader>
        <ul
          className={cn(
            "grid grid-cols-1 @2xl:grid-cols-2",
            three && "@5xl:grid-cols-3",
            beside && "@5xl:col-span-8",
            cards ? "gap-4 @2xl:gap-5" : "-mb-7 @2xl:-mb-12 @2xl:gap-x-10",
          )}
        >
          {features.map((feature) => (
            <li
              key={feature.title}
              className={cn(
                // Icon, name, text and link are rows of the outer grid: they stand level when one name takes two lines.
                "relative flex min-w-0 gap-4 @2xl:grid @2xl:grid-cols-1 @2xl:grid-rows-subgrid @2xl:gap-y-0",
                linked ? "@2xl:row-span-4" : "@2xl:row-span-3",
                cards
                  ? "rounded-2xl border border-border bg-card p-5 text-card-foreground @2xl:p-7"
                  : ["pt-6 pb-7 @2xl:pt-8 @2xl:pb-12", line.all, three ? line.three : line.two],
              )}
            >
              <IconTile className="@2xl:mb-5">{feature.icon}</IconTile>
              <div className="min-w-0 @2xl:contents">
                <SectionItemTitle>{feature.title}</SectionItemTitle>
                <p className="mt-1.5 max-w-md text-pretty text-muted-foreground">
                  {feature.description}
                </p>
                {feature.link && (
                  <Link
                    href={feature.link.href}
                    standalone
                    variant="quiet"
                    tone="default"
                    icon={<ArrowRightIcon className="rtl:-scale-x-100" />}
                    className="mt-3 justify-self-start font-medium text-sm @2xl:mt-4"
                  >
                    {feature.link.label}
                  </Link>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
