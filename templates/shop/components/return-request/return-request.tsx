import { Section, SectionHeader, type SectionProps, SectionTitle } from "glowyx-ui";
import type { ReactNode } from "react";
import { text } from "./return-request-data";
import { ReturnRequestView, type ReturnRequestViewProps } from "./return-request-view";

export interface ReturnRequestProps
  extends Omit<SectionProps, "title" | "children" | "headingLevel">,
    ReturnRequestViewProps {
  title?: ReactNode;
}

/** From an order to the label in four short steps: what goes back, what for, how, and a last look. */
export function ReturnRequest({
  title = text.title,
  headingLevel = 1,
  // What the part in the browser takes. It has the samples by itself, so they aren't sent twice.
  order,
  onFind,
  onSend,
  reasons,
  reasonRequired,
  outcomes,
  ways,
  problem,
  withdraw,
  deliveryBack,
  keepAs,
  path,
  now,
  timeZone,
  locale,
  labels,
  ...props
}: ReturnRequestProps) {
  return (
    <Section headingLevel={headingLevel} spacing="sm" {...props}>
      <div className="mx-auto max-w-[44rem]">
        <SectionHeader className="mb-2">
          <SectionTitle size="sm" className="@max-[14rem]/section:text-lg">
            {title}
          </SectionTitle>
        </SectionHeader>
        <ReturnRequestView
          {...{ order, onFind, onSend, reasons, reasonRequired, outcomes, ways, problem }}
          {...{ withdraw, deliveryBack, keepAs, path, now, timeZone, locale, labels }}
          headingLevel={headingLevel}
        />
      </div>
    </Section>
  );
}
