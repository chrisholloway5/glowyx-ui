import { cn } from "cn";
import {
  Button,
  buttonVariants,
  formatDate,
  LinkArea,
  LinkOverlay,
  SearchField,
  Section,
  SectionDescription,
  SectionEyebrow,
  SectionItemTitle,
  SectionPanel,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import type { ReactNode } from "react";
import { NotFoundPageAddress, NotFoundPageWay } from "./not-found-page-address";
import {
  type Action,
  action as ourAction,
  address as ourAddress,
  labels as ourLabels,
  locale as ourLocale,
  pages as ourPages,
  picture as ourPicture,
  popular as ourPopular,
  removed as ourRemoved,
  report as ourReport,
  scene as ourScene,
  search as ourSearch,
  type RemovedPage,
  type SearchAction,
  text,
} from "./not-found-page-data";
import type { PageLink } from "./not-found-page-guess";

export interface NotFoundPageProps extends Omit<SectionProps, "title" | "children"> {
  /**
   * `site` helps people on, with a search and a list. `plain` is for an app: a sentence and the way back.
   * `picture` fills the window with a scene.
   */
  look?: "site" | "plain" | "picture";
  /** The number above the title, or `null` for none. */
  code?: ReactNode;
  title?: ReactNode;
  /** What stands there when nothing is like the address. */
  description?: ReactNode;
  /** The address that was asked for. Default: the one in the window. */
  address?: string;
  /** The pages that a mistyped address may have meant: all that you have, or those that matter. */
  pages?: readonly PageLink[];
  /** The pages that most people look for, up to ten. An empty list leaves them out. */
  popular?: readonly PageLink[];
  /** Pages that you took down on purpose. */
  removed?: readonly RemovedPage[];
  /** Where your search is, or `null` if you have none. */
  search?: SearchAction | null;
  /** The button of `plain` and `picture`. */
  action?: Action | null;
  /** Where people can tell you about a wrong link of yours. */
  report?: Action | null;
  /** A small one beside the words, or the scene of `picture`. */
  picture?: ReactNode;
  labels?: Partial<typeof ourLabels>;
  locale?: string;
}

/** As many columns as leave no page alone in a row: up to five stand side by side. */
const columnsFor = (count: number) =>
  count < 6 ? count : count % 5 === 0 ? 5 : count % 3 === 0 ? 3 : 4;
const columns: Readonly<Record<number, string>> = {
  2: "@5xl:grid-cols-2",
  3: "@5xl:grid-cols-3",
  4: "@5xl:grid-cols-4",
  5: "@5xl:grid-cols-5",
};

/** The page for an address that leads nowhere: what was meant, a search, and the pages most people want. */
export function NotFoundPage({
  look = "site",
  headingLevel = 1,
  code = text.code,
  title = text.title,
  description = text.description,
  address = ourAddress,
  pages = ourPages,
  popular = ourPopular,
  removed = ourRemoved,
  search = ourSearch,
  action = ourAction,
  report = ourReport,
  picture = look === "picture" ? ourScene : ourPicture,
  labels: ownLabels,
  locale = ourLocale,
  className,
  ...props
}: NotFoundPageProps) {
  const { removed: removedOn, ...labels } = { ...ourLabels, ...ownLabels };
  const gone = removed.map(({ href, date, instead }) => ({
    ...{ href, instead },
    text: removedOn(formatDate(date, { locale, dateStyle: "long" })),
  }));
  const plain = look === "plain";

  const head = (
    <>
      {code && <SectionEyebrow>{code}</SectionEyebrow>}
      <SectionTitle size="lg" className={cn(code && "mt-2")}>
        {title}
      </SectionTitle>
    </>
  );
  const sentence = description && <SectionDescription>{description}</SectionDescription>;
  const button = action && (
    <a
      href={action.href}
      className={cn(
        buttonVariants({ size: "lg" }),
        "@max-2xl:wrap-anywhere @max-2xl:h-auto @max-2xl:min-h-11 @max-2xl:max-w-full @max-2xl:whitespace-normal @max-2xl:py-2 @max-2xl:text-center",
      )}
    >
      {action.label}
    </a>
  );

  if (plain) {
    return (
      <Section headingLevel={headingLevel} className={className} {...props}>
        <div className="mx-auto flex max-w-xl flex-col items-center text-center *:max-w-full">
          {picture && (
            <div aria-hidden="true" className="mb-8 w-40">
              {picture}
            </div>
          )}
          {head}
          {sentence && <div className="mt-4">{sentence}</div>}
          {button && <div className="mt-8">{button}</div>}
          {/* The way back comes with the script. Its place is there from the start, so it moves nothing. */}
          <div className="mt-3 min-h-11">
            <NotFoundPageWay labels={labels} />
          </div>
        </div>
      </Section>
    );
  }

  const help = (
    <>
      {head}
      <NotFoundPageAddress address={address} pages={pages} removed={gone} labels={labels}>
        {sentence}
      </NotFoundPageAddress>
      {search && (
        <search>
          <form action={search.action} className="flex max-w-lg flex-wrap gap-2">
            <SearchField
              name={search.name}
              size="lg"
              required
              aria-label={labels.search}
              placeholder={labels.search}
              clearLabel={labels.clear}
              className="min-w-0 grow basis-48"
            />
            <Button type="submit" size="lg" variant="outline">
              {labels.find}
            </Button>
          </form>
        </search>
      )}
    </>
  );

  if (look === "picture") {
    return (
      <Section
        headingLevel={headingLevel}
        className={cn("min-h-[min(48rem,90svh)]", className)}
        {...props}
      >
        {picture && (
          <div aria-hidden="true" className="absolute inset-0 -z-10 *:size-full *:object-cover">
            {picture}
          </div>
        )}
        {/* It hangs from above. In the middle, each line that comes with the script would lift the title. */}
        <SectionPanel tone="outlined" className="mt-28 max-w-xl @2xl:mt-[min(3rem,5svh)]">
          {help}
          <NotFoundPageWay report={report} labels={labels} className="mt-6">
            {button}
          </NotFoundPageWay>
        </SectionPanel>
      </Section>
    );
  }

  return (
    <Section headingLevel={headingLevel} className={className} {...props}>
      <div className="grid grid-cols-1 @5xl:grid-cols-12 @5xl:gap-x-8">
        {picture && (
          <div
            aria-hidden="true"
            className={cn(
              "relative isolate mb-6 w-30 @max-2xl:hidden @5xl:col-span-4 @5xl:col-start-9 @5xl:row-start-1 @5xl:mt-10 @5xl:mb-0 @5xl:w-72 @5xl:justify-self-center @5xl:self-start",
              "before:absolute before:-inset-1/3 before:-z-10 before:bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--glow-1,var(--primary))_16%,transparent),transparent)] @max-5xl:before:hidden forced-colors:before:hidden",
            )}
          >
            {picture}
          </div>
        )}
        <div className="min-w-0 max-w-160 @5xl:col-span-7 @5xl:row-start-1">{help}</div>
      </div>
      {popular.length > 0 && (
        <div className="mt-12 @5xl:mt-20">
          <SectionItemTitle>{labels.popular}</SectionItemTitle>
          <ul
            className={cn(
              "mt-4 grid grid-cols-1 @2xl:grid-cols-2 @2xl:gap-x-8 @5xl:gap-x-6",
              columns[columnsFor(popular.length)],
            )}
          >
            {popular.map(({ title: name, href, description: about }) => (
              <LinkArea
                key={`${href} ${name}`}
                render={<li />}
                className="min-w-0 border-border border-t py-4 @2xl:@max-5xl:last:odd:col-span-2"
              >
                <LinkOverlay href={href} tone="default" className="font-medium">
                  {name}
                </LinkOverlay>
                {about && <p className="mt-1 text-pretty text-muted-foreground text-sm">{about}</p>}
              </LinkArea>
            ))}
          </ul>
        </div>
      )}
      {/* Where there is one, it stands in the section's own space below, so that the footer stays where it is. */}
      <NotFoundPageWay
        report={report}
        labels={labels}
        className={cn("mt-6 [&>button]:-ms-4", popular.length > 0 && "@2xl:mt-2 @2xl:-mb-12")}
      />
    </Section>
  );
}
