import type { ReactNode } from "react";
import { OnThisPage } from "./on-this-page";
import { PageHeader, Section } from "./prose";

export interface DocsSection {
  /** Its address on the page. */
  id: string;
  title: string;
  content: ReactNode;
}

export interface DocsPageProps {
  title: string;
  /** The sentence that says what the page is for. */
  lead: ReactNode;
  /** Where the page is, above its title: links to what holds it. */
  path?: ReactNode;
  /** One quiet line under the lead. */
  facts?: ReactNode;
  /** The one thing that takes the whole column, such as a piece on show. It stands above the sections. */
  wide?: ReactNode;
  sections: readonly DocsSection[];
  /** After the last section, before Previous and Next. */
  foot?: ReactNode;
}

/**
 * The frame of every page of the docs: its opening, links to its sections, one wide thing, the
 * sections. Links and headings come from the same list, so they can't disagree. On a page of text
 * alone the links stand beside it from 1280 px.
 */
export function DocsPage({ title, lead, path, facts, wide, sections, foot }: DocsPageProps) {
  const twice = sections.find(
    ({ id }, index) => sections.findIndex((each) => each.id === id) < index,
  );
  if (twice) throw new Error(`Two sections "${twice.id}"`);

  const opening = (
    <div className="flex max-w-3xl flex-col gap-3">
      {path ? <div className="text-muted-foreground text-sm">{path}</div> : null}
      <PageHeader title={title}>{lead}</PageHeader>
      {facts ? <div className="text-muted-foreground text-sm">{facts}</div> : null}
    </div>
  );
  const links = sections.length > 1 ? <OnThisPage sections={sections} column={!wide} /> : null;
  const rest = (
    <>
      {sections.map((section) => (
        <Section key={section.id} id={section.id} title={section.title}>
          {section.content}
        </Section>
      ))}
      {foot}
    </>
  );

  if (wide) {
    return (
      <div data-full-width="" className="flex flex-col gap-14">
        <div className="flex flex-col gap-6">
          {opening}
          {links}
          <div className="min-w-0 pt-2">{wide}</div>
        </div>
        {rest}
      </div>
    );
  }
  return (
    <div className="grid gap-x-12 gap-y-6 xl:grid-cols-[minmax(0,48rem)_10rem]">
      {opening}
      {/* Read straight after the opening at every width, and drawn beside the text from 1280 px. */}
      <div className="xl:col-start-2 xl:row-span-2 xl:row-start-1">{links}</div>
      <div className="flex min-w-0 flex-col gap-14 pt-4">{rest}</div>
    </div>
  );
}
