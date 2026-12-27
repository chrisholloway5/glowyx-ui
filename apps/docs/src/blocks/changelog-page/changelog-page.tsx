import {
  buttonVariants,
  Section,
  SectionActions,
  SectionDescription,
  SectionHeader,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import type { ReactNode } from "react";
import {
  type FollowLink,
  follow as ourFollow,
  type labels as ourLabels,
  locale as ourLocale,
  type Release,
  text,
} from "./changelog-page-data";
import { ChangelogPageList } from "./changelog-page-list";

export interface ChangelogPageProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  follow?: readonly FollowLink[];
  /** The newest first. Default: those of the data file, which the list brings by itself. */
  releases?: readonly Release[];
  /** How many are in sight at first, and how many the button brings. */
  first?: number;
  /** The language that dates are written in. */
  locale?: string;
  labels?: Partial<typeof ourLabels>;
}

/** What changed and when: the releases of a product, with a search and a filter. */
export function ChangelogPage({
  headingLevel = 1,
  title = text.title,
  description = text.description,
  follow = ourFollow,
  releases,
  first = 5,
  locale = ourLocale,
  labels,
  ...props
}: ChangelogPageProps) {
  return (
    <Section headingLevel={headingLevel} {...props}>
      <div className="mb-10 flex flex-col gap-x-12 gap-y-6 @3xl:flex-row @3xl:items-end @3xl:justify-between">
        <SectionHeader className="mb-0">
          <SectionTitle size="lg">{title}</SectionTitle>
          {description && <SectionDescription>{description}</SectionDescription>}
        </SectionHeader>
        {follow.length > 0 && (
          <SectionActions className="not-first:mt-0 @3xl:w-auto @3xl:shrink-0 print:hidden">
            {follow.map(({ label, href, icon }) => (
              <a key={label} href={href} className={buttonVariants({ variant: "outline" })}>
                {icon}
                {label}
              </a>
            ))}
          </SectionActions>
        )}
      </div>
      <ChangelogPageList releases={releases} first={first} locale={locale} labels={labels} />
    </Section>
  );
}
