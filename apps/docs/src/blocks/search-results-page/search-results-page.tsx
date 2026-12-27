import { Section, SectionHeader, type SectionProps, SectionTitle } from "glowyx-ui";
import type { ReactNode } from "react";
import { text } from "./search-results-page-data";
import { SearchResultsList, type SearchResultsListProps } from "./search-results-page-list";

export interface SearchResultsPageProps
  extends Omit<SectionProps, "title" | "children" | keyof SearchResultsListProps>,
    Omit<SearchResultsListProps, "level"> {
  title?: ReactNode;
}

/** The page behind the search of a website: words in the address, results of all kinds, and a way on. */
export function SearchResultsPage({
  title = text.title,
  search,
  address,
  first,
  startWith,
  perPage,
  popular,
  ask,
  labels,
  locale,
  headingLevel = 1,
  ...props
}: SearchResultsPageProps) {
  return (
    <Section headingLevel={headingLevel} spacing="sm" {...props}>
      <SectionHeader className="mb-6">
        <SectionTitle>{title}</SectionTitle>
      </SectionHeader>
      <SearchResultsList
        search={search}
        address={address}
        first={first}
        startWith={startWith}
        perPage={perPage}
        popular={popular}
        ask={ask}
        labels={labels}
        locale={locale}
        level={headingLevel + 1}
      />
    </Section>
  );
}
