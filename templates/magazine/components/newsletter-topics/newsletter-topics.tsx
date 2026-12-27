import {
  Section,
  SectionDescription,
  SectionHeader,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import type { ReactNode } from "react";
import { NewsletterTopicsChoice } from "./newsletter-topics-choice";
import {
  type Letter,
  type labels as ourLabels,
  locale as ourLocale,
  privacyHref as ourPrivacyHref,
  text,
} from "./newsletter-topics-data";

export interface NewsletterTopicsProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  letters?: readonly Letter[];
  /** The ids of those that somebody has already. Without it the address may choose: `?letter=kitchen`. */
  chosen?: readonly string[];
  /** Whose letters they are. The section then changes a choice, and asks for no address. */
  email?: string;
  note?: ReactNode;
  privacyHref?: string | null;
  /** Where the browser sends an address without a script. */
  action?: string;
  locale?: string;
  labels?: Partial<typeof ourLabels>;
}

/** Several letters to choose from, with the month that they make, and one address for all of them. */
export function NewsletterTopics({
  title = text.title,
  description = text.description,
  letters,
  chosen,
  email,
  note = text.note,
  privacyHref = ourPrivacyHref,
  action,
  locale = ourLocale,
  labels,
  ...props
}: NewsletterTopicsProps) {
  return (
    <Section {...props}>
      <SectionHeader>
        <SectionTitle>{title}</SectionTitle>
        {description && <SectionDescription>{description}</SectionDescription>}
      </SectionHeader>
      <NewsletterTopicsChoice
        letters={letters}
        chosen={chosen}
        email={email}
        note={note}
        privacyHref={privacyHref ?? undefined}
        action={action}
        locale={locale}
        labels={labels}
      />
    </Section>
  );
}
