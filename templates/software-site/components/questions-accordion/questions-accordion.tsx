import {
  Link,
  type Question,
  QuestionList,
  Section,
  SectionDescription,
  SectionHeader,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import { ArrowRightIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  type HelpLine,
  help as ourHelp,
  questions as ourQuestions,
  text,
} from "./questions-accordion-data";

export interface QuestionsAccordionProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  questions?: readonly Question[];
  /** `lines` has a hairline between two questions, and `cards` a card for each. */
  look?: "lines" | "cards";
  /** The ids of the questions that are open at first. The address opens its own as well. */
  defaultOpen?: readonly string[];
  /** The line below the list, or `null` for none. */
  help?: HelpLine | null;
}

/** Common questions in one column, each opening to its answer. None closes because another opens. */
export function QuestionsAccordion({
  title = text.title,
  description = text.description,
  questions = ourQuestions,
  look = "lines",
  defaultOpen,
  help = ourHelp,
  ...props
}: QuestionsAccordionProps) {
  return (
    <Section {...props}>
      <SectionHeader
        align="center"
        // The questions begin at the start of the line, and on a phone so does everything above them.
        className="@max-2xl:items-start @max-2xl:text-start"
      >
        <SectionTitle>{title}</SectionTitle>
        {description && <SectionDescription>{description}</SectionDescription>}
      </SectionHeader>
      <div className="mx-auto max-w-176">
        <QuestionList
          questions={questions}
          layout={look}
          defaultValue={defaultOpen}
          // An address for each is enough here. The button that copies it belongs on a page of help.
          linkable={false}
          className={look === "lines" ? "border-border not-empty:border-y" : undefined}
        />
        {help && (
          <p className="mt-8 text-muted-foreground @2xl:text-center">
            {help.text}{" "}
            <Link
              href={help.href}
              standalone
              tone="default"
              icon={<ArrowRightIcon className="rtl:-scale-x-100" />}
              className="font-medium"
            >
              {help.label}
            </Link>
          </p>
        )}
      </div>
    </Section>
  );
}
