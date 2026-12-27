import { cn } from "cn";
import {
  buttonVariants,
  type Question,
  QuestionList,
  Section,
  SectionDescription,
  SectionHeader,
  SectionItemTitle,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import type { ReactNode } from "react";
import {
  type Colleague,
  colleague as ourColleague,
  questions as ourQuestions,
  text,
} from "./questions-split-data";

export interface QuestionsSplitProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  questions?: readonly Question[];
  /** The ids of the questions that are open at first. The address opens its own as well. */
  defaultOpen?: readonly string[];
  /** Whom people can ask when their question isn't here, or `null`. */
  colleague?: Colleague | null;
}

/** Questions at one side. At the other the title, and a person who stays in view while the answers go by. */
export function QuestionsSplit({
  title = text.title,
  description = text.description,
  questions = ourQuestions,
  defaultOpen,
  colleague = ourColleague,
  ...props
}: QuestionsSplitProps) {
  return (
    <Section {...props}>
      {/* The person comes last in the page, as whoever gets there hasn't found the answer. A wide page has
          room beside the questions, and puts them below the title. */}
      <div className="grid grid-cols-1 gap-y-10 @5xl:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] @5xl:grid-rows-[auto_minmax(0,1fr)] @5xl:gap-x-20">
        <SectionHeader className="mb-0!">
          <SectionTitle>{title}</SectionTitle>
          {description && <SectionDescription>{description}</SectionDescription>}
        </SectionHeader>
        <QuestionList
          questions={questions}
          defaultValue={defaultOpen}
          linkable={false}
          className={cn(
            "min-w-0 border-border not-empty:border-y @5xl:col-start-2 @5xl:self-start @5xl:row-start-1",
            colleague && "@5xl:row-span-2",
          )}
        />
        {colleague && (
          <div
            className={cn(
              "@5xl:col-start-1 @5xl:row-start-2 @5xl:self-start",
              // In a low window its lower half would never come into view.
              "[@media(min-height:36rem)]:@5xl:sticky [@media(min-height:36rem)]:@5xl:top-[calc(var(--glowyx-inset-top,0px)+2rem)]",
            )}
          >
            <div className="flex min-w-0 flex-wrap items-start gap-x-5 gap-y-4 @5xl:max-w-80 @5xl:flex-col">
              {colleague.picture && (
                <div className="size-20 shrink-0 overflow-hidden rounded-xl bg-muted *:size-full *:object-cover @5xl:size-24">
                  {colleague.picture}
                </div>
              )}
              <div className="min-w-0 max-w-full grow basis-56 @5xl:basis-auto">
                <SectionItemTitle>{colleague.title}</SectionItemTitle>
                {colleague.text && (
                  <p className="mt-1.5 max-w-[52ch] text-pretty text-muted-foreground">
                    {colleague.text}
                  </p>
                )}
                {colleague.hours && (
                  <div className="mt-3 text-muted-foreground text-sm">{colleague.hours}</div>
                )}
                <a
                  href={colleague.action.href}
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "mt-5 h-auto min-h-11 max-w-full whitespace-normal wrap-anywhere py-2 text-center @2xl:min-h-10",
                  )}
                >
                  {colleague.action.label}
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </Section>
  );
}
