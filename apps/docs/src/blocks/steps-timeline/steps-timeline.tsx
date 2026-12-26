import { cn } from "cn";
import {
  buttonVariants,
  Section,
  SectionActions,
  SectionDescription,
  SectionHeader,
  SectionItemTitle,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import type { CSSProperties, ReactNode } from "react";
import {
  end as ourEnd,
  labels as ourLabels,
  steps as ourSteps,
  type TimelineStep,
  text,
} from "./steps-timeline-data";

export interface StepsTimelineProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  steps?: readonly TimelineStep[];
  /** What people have at the end, with the button. */
  end?: { title: string; text?: string; action?: { label: string; href: string } } | null;
  labels?: Partial<typeof ourLabels>;
}

/** Five of twelve columns for when, seven for what, on the same lines as a grid of twelve. */
const split = "@5xl:grid-cols-[minmax(0,calc(41.667%-1.167rem))_minmax(0,1fr)] @5xl:gap-x-8";

/** The steps of something long, down the page, each with its share of the whole time. */
export function StepsTimeline({
  title = text.title,
  description = text.description,
  steps = ourSteps,
  end = ourEnd,
  labels: ownLabels,
  ...props
}: StepsTimelineProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const whole = steps.every(({ span }) => span)
    ? Math.max(...steps.map(({ span }) => span?.[1] ?? 0))
    : 0;
  return (
    <Section {...props}>
      <SectionHeader
        layout="split"
        className="@5xl/section:grid-cols-[minmax(0,calc(41.667%-1.167rem))_minmax(0,1fr)] @5xl/section:gap-x-8"
      >
        <SectionTitle>{title}</SectionTitle>
        {description && <SectionDescription>{description}</SectionDescription>}
      </SectionHeader>
      <ol
        // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without marks for none
        role="list"
      >
        {steps.map((step) => (
          <li
            key={step.title}
            className={cn(
              // With nothing after the list, the last step ends with its words.
              "relative grid grid-cols-1 pb-14 @5xl:pb-20 [ol:last-child>&:last-child]:pb-0",
              split,
            )}
          >
            <Line />
            {(step.time || whole > 0) && (
              <div className="ps-9 @5xl:ps-0">
                {/* It stays beside its step while that goes by. */}
                <div className="mb-3 @5xl:sticky @5xl:top-[calc(var(--glowyx-inset-top,0px)+2rem)] @5xl:mb-0 @5xl:max-w-[calc(100%-3rem)]">
                  {step.time && (
                    <p className="text-balance font-medium text-muted-foreground tabular-nums @5xl:text-foreground @5xl:text-xl/7">
                      <bdi>{step.time}</bdi>
                    </p>
                  )}
                  {whole > 0 && step.span && <Share span={step.span} whole={whole} />}
                </div>
              </div>
            )}
            <div className="min-w-0 ps-9 @5xl:col-start-2 @5xl:ps-0">
              <SectionItemTitle size="lg">{step.title}</SectionItemTitle>
              {step.text && (
                <div className="mt-2 max-w-[58ch] text-pretty text-muted-foreground">
                  {step.text}
                </div>
              )}
              {step.needs && step.needs.length > 0 && (
                <div className="mt-5 text-sm">
                  <p className="font-medium">{labels.needs}</p>
                  <ul className="mt-1 list-none text-muted-foreground">
                    {step.needs.map((one) => (
                      <li key={one}>{one}</li>
                    ))}
                  </ul>
                </div>
              )}
              {step.picture && (
                <div className="mt-7 aspect-3/2 overflow-hidden rounded-xl bg-muted *:size-full *:object-cover @2xl:aspect-2/1">
                  {step.picture}
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
      {end && (
        <div className={cn("relative grid grid-cols-1", split)}>
          {/* The line of the steps ends in this one. */}
          <span
            aria-hidden="true"
            className="absolute start-1.5 end-0 top-0 border-foreground border-t @5xl:start-[calc(41.667%-1.333rem)]"
          />
          <div className="min-w-0 ps-9 pt-7 @5xl:col-start-2 @5xl:ps-0">
            <SectionItemTitle size="lg">{end.title}</SectionItemTitle>
            {end.text && (
              <p className="mt-2 max-w-[58ch] text-pretty text-muted-foreground">{end.text}</p>
            )}
            {end.action && (
              <SectionActions>
                <a href={end.action.href} className={buttonVariants({ size: "lg" })}>
                  {end.action.label}
                </a>
              </SectionActions>
            )}
          </div>
        </div>
      )}
    </Section>
  );
}

/** The step's part of the whole time. The words above it say the same. */
function Share({ span: [from, to], whole }: { span: readonly [number, number]; whole: number }) {
  const place = {
    "--from": `${((from / whole) * 100).toFixed(2)}%`,
    "--share": `${(((to - from) / whole) * 100).toFixed(2)}%`,
  } as CSSProperties;
  return (
    <div
      aria-hidden="true"
      style={place}
      className="relative mt-3 h-1.5 max-w-80 bg-border [print-color-adjust:exact] @5xl:max-w-none forced-colors:border forced-colors:border-[CanvasText]"
    >
      <span className="absolute inset-y-0 start-(--from) w-(--share) min-w-1 bg-foreground forced-colors:bg-[CanvasText] forced-colors:forced-color-adjust-none" />
    </div>
  );
}

/**
 * The line of one step with its dot, cut out of a strip by a mask. The strip is filled down to six tenths
 * of the window, where people read: a box of no height sticks there and paints all that is above it. So
 * nothing listens to the scrolling, and nothing is drawn anew. With reduced motion it is filled from the start.
 * It goes down to the next step, that of the last one to the end, and to its own dot where nothing comes after.
 */
function Line() {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "-bottom-2 [li:last-child>&]:bottom-0 [ol:last-child>li:last-child>&]:bottom-auto [ol:last-child>li:last-child>&]:h-3.5",
        "absolute start-0 top-2 w-3.5 overflow-clip bg-border [print-color-adjust:exact] mask-[radial-gradient(circle_at_50%_0.4375rem,#000_0.4375rem,transparent_calc(0.4375rem+0.5px)),linear-gradient(to_right,transparent_calc(50%-1px),#000_calc(50%-1px),#000_calc(50%+1px),transparent_calc(50%+1px))] @5xl:start-[calc(41.667%-1.733rem)] motion-reduce:bg-primary print:bg-primary forced-colors:forced-color-adjust-none forced-colors:bg-[CanvasText]",
      )}
    >
      <span className="sticky top-[60vh] block h-0 before:absolute before:inset-x-0 before:bottom-0 before:h-[400vh] before:bg-primary motion-reduce:hidden forced-colors:hidden" />
    </span>
  );
}
