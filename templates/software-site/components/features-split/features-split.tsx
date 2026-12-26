import { cn } from "cn";
import {
  buttonVariants,
  Link,
  List,
  ListItem,
  Section,
  SectionActions,
  SectionDescription,
  SectionEyebrow,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import { ArrowRightIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  type FeaturePoint,
  picture as ourPicture,
  points as ourPoints,
  text,
} from "./features-split-data";

interface FeatureLink {
  label: string;
  href: string;
}

export interface FeaturesSplitProps extends Omit<SectionProps, "title" | "children"> {
  /** Where the picture stands on a wide page. In the source, and on a phone, the words come first. */
  side?: "start" | "end";
  eyebrow?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  points?: readonly FeaturePoint[];
  action?: FeatureLink | null;
  /** The quieter way, or `null` for none. */
  secondAction?: FeatureLink | null;
  picture?: ReactNode;
}

/** The three lights of the theme behind the picture's lower corner. The section cuts them off at the page's edge. */
const light = [
  "before:pointer-events-none before:absolute before:-bottom-[16%] before:-z-10 before:h-4/5 before:w-4/5 forced-colors:before:hidden",
  "before:bg-[radial-gradient(closest-side_at_62%_55%,color-mix(in_oklab,var(--glow-1,var(--primary))_38%,transparent),transparent),radial-gradient(closest-side_at_36%_62%,color-mix(in_oklab,var(--glow-2,var(--primary))_26%,transparent),transparent)]",
].join(" ");

/** One thing told in full: the words, and a large picture beside them. */
export function FeaturesSplit({
  side = "end",
  eyebrow = text.eyebrow,
  title = text.title,
  description = text.description,
  points = ourPoints,
  action = text.action,
  secondAction = text.secondAction,
  picture = ourPicture,
  ...props
}: FeaturesSplitProps) {
  return (
    <Section {...props}>
      <div className="grid grid-cols-1 items-start gap-10 @5xl:grid-cols-12 @5xl:gap-x-16">
        <div
          className={cn(
            "min-w-0 @5xl:col-span-5 @5xl:self-center",
            side === "start" && "@5xl:order-last",
          )}
        >
          {eyebrow && <SectionEyebrow>{eyebrow}</SectionEyebrow>}
          <SectionTitle>{title}</SectionTitle>
          {description && <SectionDescription>{description}</SectionDescription>}
          {points.length > 0 && (
            <List
              marker="check"
              tone="primary"
              spacing="roomy"
              // On a tablet two stand side by side, each with its mark.
              className="mt-7 text-pretty text-muted-foreground @2xl:@max-5xl:grid-cols-[auto_minmax(0,1fr)_auto_minmax(0,1fr)]"
            >
              {points.map((point) => (
                <ListItem
                  key={point.start}
                  markerLabel=""
                  className="@2xl:@max-5xl:col-span-2 @2xl:@max-5xl:pe-6"
                >
                  <strong className="font-semibold text-foreground">{point.start}</strong>{" "}
                  {point.text}
                </ListItem>
              ))}
            </List>
          )}
          {(action || secondAction) && (
            <SectionActions stretch className="gap-x-6">
              {action && (
                <a href={action.href} className={buttonVariants({ size: "lg" })}>
                  {action.label}
                </a>
              )}
              {secondAction && (
                <Link
                  href={secondAction.href}
                  standalone
                  variant="quiet"
                  tone="default"
                  icon={<ArrowRightIcon className="rtl:-scale-x-100" />}
                  className="font-medium"
                >
                  {secondAction.label}
                </Link>
              )}
            </SectionActions>
          )}
        </div>
        {/* Beside longer words the picture stays in sight. */}
        <div
          className={cn(
            "relative isolate min-w-0 @5xl:sticky @5xl:top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+2rem)] @5xl:col-span-7",
            light,
            side === "start" ? "before:-start-[15%]" : "before:-end-[15%]",
          )}
        >
          <div className="rounded-3xl border border-border bg-card/70 p-2 shadow-black/5 shadow-xl">
            <div className="overflow-hidden rounded-2xl border border-border bg-card">
              {picture}
            </div>
          </div>
        </div>
      </div>
    </Section>
  );
}
