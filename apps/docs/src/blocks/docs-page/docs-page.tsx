import { cn } from "cn";
import {
  Breadcrumbs,
  BreadcrumbsItem,
  BreadcrumbsLink,
  BreadcrumbsList,
  BreadcrumbsSeparator,
  Callout,
  CalloutContent,
  Container,
  type ContainerProps,
  Heading,
  Link,
  NextLink,
  PreviousLink,
  PreviousNext,
  Prose,
  TableOfContents,
} from "glowyx-ui";
import { Fragment, type ReactNode } from "react";
import {
  type DocsHeading,
  type DocsNotice,
  type DocsTreeGroup,
  handbook as ourHandbook,
  headings as ourHeadings,
  labels as ourLabels,
  path as ourPath,
  tree as ourTree,
  text,
} from "./docs-page-data";
import { pagesIn, placeInTree, plainPath } from "./docs-page-places";
import { DocsPageRead } from "./docs-page-read";
import { DocsPageText } from "./docs-page-text";
import { DocsTreeButton, DocsTreeColumn } from "./docs-page-tree";

export interface DocsPageProps extends Omit<ContainerProps, "title" | "children" | "size"> {
  /** All pages by group. The line above the title and the pages before and after follow from it. */
  tree?: readonly DocsTreeGroup[];
  /** The address of the open page. */
  path?: string;
  title?: string;
  /** A sentence below the title. */
  lead?: ReactNode;
  /** The headings in the text. Without them the page finds them by itself once it runs. */
  headings?: readonly DocsHeading[];
  /** The text: what your Markdown, MDX or CMS makes of it. */
  children?: ReactNode;
  /** Below the title: that the page is out of date, a draft, or not translated. Default none. */
  notice?: DocsNotice | null;
  /** What the pages are a part of, with its version. */
  handbook?: { title: string; href: string } | null;
  /** At the end of the text, such as Documentation Footer. Left out, links to the pages before and after. */
  foot?: ReactNode;
  /** Notes in the reader's browser that the page was opened, for Documentation Home Page. Default false. */
  remember?: boolean;
  /** For a layout that has a `main` already: the text then brings none. Default false. */
  inMain?: boolean;
  headingLevel?: 1 | 2 | 3 | 4;
  labels?: Partial<typeof ourLabels>;
}

/** A page of a documentation: the list of all pages, the text, and what is on this page. */
export function DocsPage({
  tree = ourTree,
  path = ourPath,
  title = text.title,
  lead = text.lead,
  children,
  // Those of the sample belong to the text of the sample.
  headings = children === undefined ? ourHeadings : undefined,
  notice = null,
  handbook = ourHandbook,
  foot,
  remember = false,
  inMain = false,
  headingLevel = 1,
  labels: ownLabels,
  className,
  ...props
}: DocsPageProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const { section, above, previous, next } = placeInTree(tree, path);
  const trail: { title: string; href?: string }[] = [
    ...(handbook ? [handbook] : []),
    ...(section ? [{ title: section }] : []),
    ...above,
  ];
  const hasTree = tree.some(({ pages }) => pages.length > 0);
  // As the list writes it, since the home page looks it up in the same list.
  const address = pagesIn(tree).find(({ href }) => plainPath(href) === plainPath(path))?.href;
  const Main = inMain ? "div" : "main";
  const mainId = inMain ? "docs-text" : "main";

  return (
    <Container
      size="xl"
      {...props}
      className={cn(
        // The bar with the headings, whose height the page's own inset counts in.
        "max-xl:has-data-[slot=table-of-contents]:[--docs-bar:2.75rem] noscript:[--docs-bar:0px]",
        hasTree &&
          "lg:grid lg:grid-cols-[min(16rem,22vw)_minmax(0,1fr)] lg:gap-x-10 xl:gap-x-14 print:block",
        className,
      )}
    >
      {remember && address && <DocsPageRead page={address} />}
      {hasTree && <DocsTreeColumn tree={tree} path={path} labels={labels} skipTo={`#${mainId}`} />}
      <div className="min-w-0 xl:grid xl:grid-cols-[minmax(0,1fr)_min(14rem,17vw)] xl:gap-x-12 print:block">
        {hasTree && <DocsTreeButton tree={tree} path={path} labels={labels} title={title} />}
        <TableOfContents
          items={headings}
          from={`#${mainId}`}
          label={labels.contents}
          wideFrom="xl"
          size="sm"
          className={cn(
            "xl:col-start-2 xl:row-start-1 xl:mt-10 print:hidden",
            // From one edge of a phone to the other, with room at its start for the button of the list.
            "max-xl:-mx-(--glowyx-container-side) max-xl:w-[calc(100%+2*var(--glowyx-container-side))] max-xl:noscript:mx-0 max-xl:noscript:w-full max-xl:noscript:pt-6",
            "max-xl:[&_[data-slot=table-of-contents-trigger]]:px-(--glowyx-container-side)",
            "[&_[data-slot=table-of-contents-trigger-label]]:truncate",
            hasTree && "max-lg:[&_[data-slot=table-of-contents-trigger]]:ps-[45%]",
            // Beside the page's name there is room for the heading or for what it is, not for both.
            "max-lg:[&_[data-slot=table-of-contents-trigger-label]:has(+[data-slot=table-of-contents-current]:not(:empty))]:sr-only",
            "[&_[data-slot=table-of-contents-current]]:text-foreground",
          )}
        />
        <Main
          id={mainId}
          className={cn(
            "mx-auto w-full min-w-0 max-w-[46rem] pt-8 xl:col-start-1 xl:row-start-1 xl:pt-10 print:max-w-none print:pt-0",
            // The bar comes with the script where nobody gave the headings, and its room is there before.
            headings === undefined && "max-xl:not-[[data-slot=table-of-contents]~*]:pt-19",
          )}
        >
          {trail.length > 0 && (
            <Breadcrumbs label={labels.trail} className="mb-3">
              <BreadcrumbsList size="sm">
                {trail.map(({ title: name, href }, at) => (
                  <Fragment key={href ?? name}>
                    {at > 0 && <BreadcrumbsSeparator variant="slash" />}
                    <BreadcrumbsItem>
                      {href ? <BreadcrumbsLink href={href}>{name}</BreadcrumbsLink> : name}
                    </BreadcrumbsItem>
                  </Fragment>
                ))}
              </BreadcrumbsList>
            </Breadcrumbs>
          )}
          <Heading level={headingLevel} size="title-xl">
            {title}
          </Heading>
          {lead && (
            <p className="mt-3 text-pretty text-lg/7 text-muted-foreground wrap-break-word">
              {lead}
            </p>
          )}
          {notice && (
            <Callout tone={notice.tone ?? "warning"} toneLabel={labels.notice} className="mt-6">
              <CalloutContent>
                {notice.text}
                {notice.link && (
                  <>
                    {" "}
                    <Link href={notice.link.href}>{notice.link.label}</Link>
                  </>
                )}
              </CalloutContent>
            </Callout>
          )}
          <Prose
            measure="none"
            className="mt-10 print:[&_a[href^=http]]:after:content-['_('attr(href)')']"
          >
            {children ?? <DocsPageText level={Math.min(headingLevel + 1, 5) as 2} />}
          </Prose>
          {foot === undefined
            ? (previous || next) && (
                <PreviousNext label={labels.pages} className="mt-12 mb-12">
                  {previous && <PreviousLink {...previous} label={labels.previous} />}
                  {next && <NextLink {...next} label={labels.next} />}
                </PreviousNext>
              )
            : foot && <div className="mt-10">{foot}</div>}
        </Main>
      </div>
    </Container>
  );
}
