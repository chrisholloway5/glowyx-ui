import {
  Section,
  SectionDescription,
  SectionHeader,
  type SectionProps,
  SectionTitle,
  type Topic,
} from "glowyx-ui";
import type { ReactNode } from "react";
import {
  type ArchivePiece,
  inside as ourInside,
  type labels as ourLabels,
  locale as ourLocale,
  text,
} from "./blog-archive-data";
import { BlogArchiveList } from "./blog-archive-list";

export interface BlogArchiveProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  pieces?: readonly ArchivePiece[];
  /** The subjects to choose from. An empty list leaves the choice out. */
  topics?: readonly Topic[];
  /** What to say of a year without a piece, by its number. */
  gaps?: Readonly<Record<string, string>>;
  /** The address of a file with the words of every piece by its id, for a search that looks inside them too. */
  inside?: string | null;
  locale?: string;
  /** Where the paper is, for dates that have a time: "Europe/London". */
  timeZone?: string;
  labels?: Partial<typeof ourLabels>;
}

/** Every piece ever written, one line each, by year and month. All of them are in the server's page. */
export function BlogArchive({
  title = text.title,
  description = text.description,
  headingLevel = 1,
  pieces,
  topics,
  gaps,
  inside = ourInside,
  locale = ourLocale,
  timeZone,
  labels,
  ...props
}: BlogArchiveProps) {
  return (
    <Section headingLevel={headingLevel} {...props}>
      <SectionHeader className="mb-8 @5xl:mb-12">
        <SectionTitle size="lg">{title}</SectionTitle>
        {description && <SectionDescription>{description}</SectionDescription>}
      </SectionHeader>
      <BlogArchiveList
        pieces={pieces}
        topics={topics}
        gaps={gaps}
        inside={inside}
        headingLevel={headingLevel}
        locale={locale}
        timeZone={timeZone}
        labels={labels}
      />
    </Section>
  );
}
