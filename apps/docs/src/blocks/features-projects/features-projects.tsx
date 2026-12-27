import {
  type AddressSearch,
  buttonVariants,
  Section,
  SectionActions,
  SectionDescription,
  SectionEyebrow,
  SectionHeader,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import type { ReactNode } from "react";
import { type labels, more as ourMore, type Project, text } from "./features-projects-data";
import { FeaturesProjectsList } from "./features-projects-list";

export interface FeaturesProjectsProps extends Omit<SectionProps, "title" | "children"> {
  /** Large pictures in two columns, each in its own shape, or a line for each project. */
  look?: "pictures" | "list";
  eyebrow?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  projects?: readonly Project[];
  /** `false` shows them all, without the chips. They need two kinds of work in any case. */
  filter?: boolean;
  /** The query of the page's address, as the server has it: then `?kind=Gardens` holds from the first look. */
  search?: AddressSearch;
  more?: { label: string; href: string } | null;
  labels?: Partial<typeof labels>;
}

/** Finished projects as large pictures with name, year and kind, to filter by kind. */
export function FeaturesProjects({
  look = "pictures",
  eyebrow,
  title = text.title,
  description = text.description,
  projects,
  filter = true,
  search,
  more = ourMore,
  labels,
  ...props
}: FeaturesProjectsProps) {
  return (
    <Section {...props}>
      <FeaturesProjectsList
        look={look}
        projects={projects}
        filter={filter}
        search={search}
        labels={labels}
      >
        <SectionHeader className="mb-0">
          {eyebrow && <SectionEyebrow>{eyebrow}</SectionEyebrow>}
          <SectionTitle>{title}</SectionTitle>
          {description && <SectionDescription>{description}</SectionDescription>}
        </SectionHeader>
      </FeaturesProjectsList>
      {more && (
        <SectionActions className="mt-12 @2xl:mt-16">
          <a href={more.href} className={buttonVariants({ variant: "outline", size: "lg" })}>
            {more.label}
          </a>
        </SectionActions>
      )}
    </Section>
  );
}
