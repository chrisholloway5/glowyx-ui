import { cn } from "cn";
import {
  buttonVariants,
  Section,
  SectionDescription,
  SectionHeader,
  SectionItemTitle,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import type { ReactNode } from "react";
import {
  action as ourAction,
  labels as ourLabels,
  steps as ourSteps,
  type Step,
  text,
} from "./steps-row-data";

export interface StepsRowProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  /** Three to five, in their order. */
  steps?: readonly Step[];
  /** The number of the step that the reader has reached, from 1. It is marked. */
  current?: number;
  /** The button under the last step, or `null`. */
  action?: { label: ReactNode; href: string } | null;
  labels?: Partial<typeof ourLabels>;
}

/** Three stand side by side on a tablet. Four and five have two columns there, and a row of them on a desktop. */
const columns: Readonly<Record<3 | 4 | 5, string>> = {
  3: "@2xl:grid-cols-3 @2xl:gap-x-6 @5xl:gap-x-10",
  4: "@2xl:grid-cols-2 @2xl:gap-x-10 @5xl:grid-cols-4 @5xl:gap-x-8",
  5: "@2xl:grid-cols-2 @2xl:gap-x-10 @5xl:grid-cols-5 @5xl:gap-x-6",
};

/** The rows of a step belong to the whole list, so that a long title moves all texts down and not its own alone. */
const spans: Readonly<Record<number, string>> = {
  3: "@2xl:row-span-3",
  4: "@2xl:row-span-4",
  5: "@2xl:row-span-5",
};

/** Three to five steps on one line, each with the time that it takes. */
export function StepsRow({
  title = text.title,
  description,
  steps = ourSteps,
  current,
  action = ourAction,
  labels: ownLabels,
  ...props
}: StepsRowProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const isRow = steps.length <= 3;
  const pictured = steps.some(({ picture }) => picture);
  const rows = 3 + (pictured ? 1 : 0) + (action ? 1 : 0);
  return (
    <Section {...props}>
      <SectionHeader>
        <SectionTitle>{title}</SectionTitle>
        {description && <SectionDescription>{description}</SectionDescription>}
      </SectionHeader>
      <ol
        // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without marks for none
        role="list"
        className={cn(
          "grid grid-cols-1",
          columns[Math.min(5, Math.max(3, steps.length)) as 3 | 4 | 5],
        )}
      >
        {steps.map((step, at) => {
          const isLast = at === steps.length - 1;
          const isHere = current === at + 1;
          return (
            <li
              key={step.title}
              aria-current={isHere ? "step" : undefined}
              className={cn(
                "relative grid min-w-0 grid-cols-[2.5rem_minmax(0,1fr)] content-start gap-x-4 not-last:pb-9 @2xl:grid-rows-subgrid @2xl:gap-x-3",
                spans[rows],
                // Rows of two columns have a space between them, and one row has none below it.
                isRow ? "@2xl:pb-0!" : "@2xl:@max-5xl:nth-last-2:odd:pb-0 @5xl:pb-0!",
                // On a phone the line runs down from each number to the next one.
                !isLast &&
                  "before:absolute before:start-5 before:top-12 before:bottom-2 before:border-border before:border-s @2xl:before:hidden",
              )}
            >
              <SectionItemTitle
                className={cn(
                  "col-start-2 row-start-2 mt-0.5 @2xl:col-span-2 @2xl:col-start-1 @2xl:mt-5",
                  pictured ? "@2xl:row-start-3" : "@2xl:row-start-2",
                )}
              >
                {step.title}
              </SectionItemTitle>
              {/* The time stands on the line, which goes on behind it to the next number. */}
              <p
                className={cn(
                  "col-start-2 row-start-1 flex min-h-10 min-w-0 items-center gap-3 text-muted-foreground text-sm",
                  pictured && "@2xl:row-start-2",
                  !isLast && [
                    "after:hidden after:h-0 after:min-w-3 after:grow after:border-border after:border-t",
                    isRow
                      ? "@2xl:-me-3 @5xl:-me-7 @2xl:after:block"
                      : "@5xl:-me-3 @5xl:after:block",
                  ],
                )}
              >
                {(isHere || step.time) && (
                  <span className="min-w-0 text-balance">
                    {isHere && (
                      <span className="block font-semibold text-foreground">{labels.here}</span>
                    )}
                    {step.time && <bdi>{step.time}</bdi>}
                  </span>
                )}
              </p>
              <span
                aria-hidden="true"
                className={cn(
                  "col-start-1 row-start-1 flex size-10 items-center justify-center self-center rounded-full border font-semibold tabular-nums",
                  pictured && "@2xl:row-start-2",
                  isHere
                    ? "border-primary bg-primary text-primary-foreground forced-colors:border-4"
                    : "border-border bg-card text-card-foreground",
                )}
              >
                {at + 1}
              </span>
              {step.text && (
                <div
                  className={cn(
                    "col-start-2 row-start-3 mt-1.5 max-w-[44ch] text-pretty text-muted-foreground @2xl:col-span-2 @2xl:col-start-1",
                    pictured && "@2xl:row-start-4",
                  )}
                >
                  {step.text}
                </div>
              )}
              {step.picture && (
                <div className="col-start-2 row-start-4 mt-4 aspect-3/2 overflow-hidden rounded-xl bg-muted *:size-full *:object-cover @2xl:col-span-2 @2xl:col-start-1 @2xl:row-start-1 @2xl:mt-0 @2xl:mb-6">
                  {step.picture}
                </div>
              )}
              {isLast && action && (
                <a
                  href={action.href}
                  className={cn(
                    buttonVariants(),
                    "col-start-2 mt-6 h-auto min-h-11 max-w-full justify-self-start whitespace-normal wrap-anywhere py-2 text-center @2xl:col-span-2 @2xl:col-start-1",
                    pictured ? "row-start-5" : "row-start-4 @max-2xl:row-start-5",
                  )}
                >
                  {action.label}
                </a>
              )}
            </li>
          );
        })}
      </ol>
    </Section>
  );
}
