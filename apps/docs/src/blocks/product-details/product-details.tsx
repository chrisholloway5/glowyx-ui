import { cn } from "cn";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
  DescriptionValue,
  FileThumb,
  formatBytes,
  Section,
  SectionItemTitle,
  type SectionProps,
  SectionTitle,
  ShowMore,
} from "glowyx-ui";
import { Fragment, isValidElement, type ReactNode } from "react";
import {
  care as ourCare,
  chosen as ourChosen,
  downloads as ourDownloads,
  groups as ourGroups,
  highlights as ourHighlights,
  labels as ourLabels,
  locale as ourLocale,
  picture as ourPicture,
  story as ourStory,
  units as ourUnits,
  type ProductDownload,
  type ProductFact,
  type ProductFactGroup,
  text,
} from "./product-details-data";
import { Measure, UnitSwitch, Units } from "./product-details-units";

export interface ProductDetailsProps extends Omit<SectionProps, "title" | "children"> {
  /** The story beside the facts, every part below the other in a sheet, or parts that fold. */
  look?: "columns" | "sheet" | "folded";
  title?: ReactNode;
  /** Paragraphs. */
  story?: readonly ReactNode[];
  /** Between the first paragraph and the second. */
  picture?: ReactNode;
  highlights?: typeof ourHighlights;
  groups?: readonly ProductFactGroup[];
  /** How to look after it, a line for each sign. */
  care?: readonly string[];
  downloads?: readonly ProductDownload[];
  /** What is chosen on the page, by the option's name. Facts that depend on it follow. */
  chosen?: Readonly<Record<string, string>>;
  /** The system that measures begin with. */
  units?: "metric" | "imperial";
  locale?: string;
  labels?: Partial<typeof ourLabels>;
}

type Pair = Extract<ProductFact["value"], { metric: string }>;
const isPair = (value: ProductFact["value"]): value is Pair =>
  typeof value === "object" && value !== null && !isValidElement(value) && "metric" in value;

/** The facts for what is chosen. One that is only for it takes the place of the one for all. */
function factsFor(
  facts: readonly ProductFact[],
  chosen: Readonly<Record<string, string>>,
): ProductFact[] {
  const fitting = new Map<string, ProductFact>();
  for (const fact of facts) {
    const wanted = Object.entries(fact.when ?? {});
    if (!wanted.every(([name, value]) => chosen[name] === value)) continue;
    const before = Object.keys(fitting.get(fact.label)?.when ?? {}).length;
    if (!fitting.has(fact.label) || wanted.length > before) fitting.set(fact.label, fact);
  }
  return [...fitting.values()];
}

/**
 * On a phone a part folds after its first lines, which say what is in it. From a tablet on `--fold` is
 * `none`, and so nothing is cut off, before the script runs either.
 */
const folding =
  "[--fold:7.5rem] @2xl:[--fold:none] @2xl:**:data-[slot=show-more-content]:[mask-image:none]! @2xl:**:data-[slot=show-more-action]:hidden";

/** Two facts beside each other where one would be so wide that its value is far from its name. */
const pairs = {
  columns: "",
  sheet: "@4xl:grid-cols-2 @4xl:gap-x-8",
  folded: "@2xl:grid-cols-2 @2xl:gap-x-8",
};

/** What people want to know who aren't sure yet: a story, facts, how to look after it, papers. */
export function ProductDetails({
  look = "columns",
  title = text.title,
  story = ourStory,
  picture = ourPicture,
  highlights = ourHighlights,
  groups = ourGroups,
  care = ourCare,
  downloads = ourDownloads,
  chosen = ourChosen,
  units = ourUnits,
  locale = ourLocale,
  labels: ownLabels,
  ...props
}: ProductDetailsProps) {
  const labels = { ...ourLabels, ...ownLabels };

  const shown = groups
    .map(({ title, facts }) => ({ title, facts: factsFor(facts, chosen) }))
    .filter(({ facts }) => facts.length > 0);
  const measured = shown.some(({ facts }) => facts.some(({ value }) => isPair(value)));

  /** Between the first words of a part. A line may have a comma of its own. */
  const apart = " · ";
  const parts: { id: string; title: string; summary: ReactNode; content: ReactNode }[] = [
    ...shown.map(({ title, facts }) => ({
      id: title,
      title,
      summary: facts.slice(0, 2).map(({ label, value }, at) => (
        <Fragment key={label}>
          {at > 0 && apart}
          {label}: {isPair(value) ? <Measure {...value} /> : value}
        </Fragment>
      )),
      content: (
        <DescriptionList layout="between" lines size="sm" className={pairs[look]}>
          {facts.map(({ label, value, when }) => (
            <DescriptionItem key={label}>
              <DescriptionTerm>{label}</DescriptionTerm>
              <DescriptionValue>
                {isPair(value) ? <Measure {...value} /> : value}
                {when && (
                  <span className="text-muted-foreground"> {labels.only(Object.values(when))}</span>
                )}
              </DescriptionValue>
            </DescriptionItem>
          ))}
        </DescriptionList>
      ),
    })),
    ...(care.length > 0
      ? [
          {
            id: "care",
            title: labels.care,
            summary: care.slice(0, 2).join(apart),
            content: (
              <ul className="m-0 flex list-disc flex-col gap-2 ps-5 text-sm marker:text-muted-foreground">
                {care.map((line) => (
                  <li key={line} className="wrap-anywhere">
                    {line}
                  </li>
                ))}
              </ul>
            ),
          },
        ]
      : []),
    ...(downloads.length > 0
      ? [
          {
            id: "downloads",
            title: labels.downloads,
            summary: downloads.map(({ name }) => name).join(apart),
            content: (
              <ul className="m-0 grid list-none gap-3 p-0 text-sm">
                {downloads.map(({ name, href, bytes }) => (
                  <li key={href} className="min-w-0">
                    <a
                      href={href}
                      className="group/file flex min-w-0 items-center gap-3 rounded-md text-foreground no-underline focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:outline-offset-4"
                    >
                      <FileThumb name={name} size="md" />
                      {/* In a sheet the part's title takes its line from the name, not from the drawing. */}
                      <span
                        className={cn(
                          "min-w-0 wrap-anywhere",
                          bytes !== undefined && "self-baseline",
                        )}
                      >
                        <span className="font-medium underline-offset-4 group-hover/file:underline">
                          {name}
                        </span>{" "}
                        {bytes !== undefined && (
                          <span className="block text-muted-foreground">
                            <bdi suppressHydrationWarning>{formatBytes(bytes, { locale })}</bdi>
                          </span>
                        )}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            ),
          },
        ]
      : []),
  ];

  const [opening, ...rest] = story;
  const words = story.length > 0 && (
    <div
      className={cn(
        "grid grid-cols-1 gap-5 text-pretty wrap-anywhere",
        look === "sheet" && "max-w-3xl",
      )}
    >
      <p className="m-0 max-w-prose text-lg">{opening}</p>
      {picture && (
        <div className="aspect-3/2 overflow-hidden rounded-xl bg-muted *:size-full *:object-cover">
          {picture}
        </div>
      )}
      {rest.length > 0 && (
        <ShowMore
          height="var(--fold)"
          moreLabel={labels.more}
          lessLabel={labels.less}
          hiddenLabel={typeof title === "string" ? title : text.title}
          className={cn(folding, "[--fold:14rem]")}
        >
          <div className="grid max-w-prose grid-cols-1 gap-4 text-muted-foreground">
            {rest.map((paragraph, at) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: paragraphs have no name and never change places
              <p key={at} className="m-0">
                {paragraph}
              </p>
            ))}
          </div>
        </ShowMore>
      )}
    </div>
  );

  const reasons = highlights.length > 0 && (
    <ul className="m-0 grid list-none grid-cols-1 gap-x-8 gap-y-6 p-0 @2xl:grid-cols-3">
      {highlights.map(({ icon, title, text }) => (
        <li key={title} className="min-w-0">
          <span aria-hidden="true" className="text-primary [&_svg]:size-6">
            {icon}
          </span>
          <p className="mt-3 mb-0 font-medium">{title}</p>
          <p className="mt-1 mb-0 text-pretty text-muted-foreground text-sm">{text}</p>
        </li>
      ))}
    </ul>
  );

  const heading = (
    <div
      className={cn(
        "mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 @2xl:mb-10",
        look === "folded" && "max-w-3xl",
      )}
    >
      <SectionTitle size="sm" className="min-w-0">
        {title}
      </SectionTitle>
      {measured && (
        <UnitSwitch label={labels.units} metric={labels.metric} imperial={labels.imperial} />
      )}
    </div>
  );

  const part = ({ id, title, content }: (typeof parts)[number], className?: string) => (
    <div key={id} className={cn("grid min-w-0 grid-cols-1 content-start gap-3", className)}>
      <SectionItemTitle>{title}</SectionItemTitle>
      <ShowMore
        height="var(--fold)"
        moreLabel={labels.more}
        lessLabel={labels.less}
        hiddenLabel={title}
        className={cn(folding, "min-w-0")}
      >
        {content}
      </ShowMore>
    </div>
  );

  return (
    <Section {...props}>
      <Units initial={units}>
        {heading}
        {look === "columns" && (words || reasons || parts.length > 0) && (
          <div className="grid grid-cols-1 gap-x-16 gap-y-12 @4xl:grid-cols-12">
            {(words || reasons) && (
              <div className="grid min-w-0 grid-cols-1 content-start gap-10 @4xl:col-span-7">
                {words}
                {reasons}
              </div>
            )}
            {parts.length > 0 && (
              <div
                className={cn(
                  "grid min-w-0 grid-cols-1 content-start gap-x-8 gap-y-10",
                  words || reasons ? "@4xl:col-span-5" : "@2xl:grid-cols-2 @4xl:col-span-12",
                )}
              >
                {parts.map((one) => part(one))}
              </div>
            )}
          </div>
        )}
        {look === "sheet" && (words || reasons || parts.length > 0) && (
          <div className="grid grid-cols-1 gap-12">
            {reasons}
            {parts.length > 0 && (
              <div className="grid gap-10 @2xl:gap-0 @2xl:border-border @2xl:border-t">
                {parts.map((one) =>
                  part(
                    one,
                    "@2xl:grid-cols-[14rem_minmax(0,1fr)] @2xl:items-baseline @2xl:gap-x-8 @2xl:border-border @2xl:border-b @2xl:py-8",
                  ),
                )}
              </div>
            )}
            {words}
          </div>
        )}
        {look === "folded" && (words || reasons || parts.length > 0) && (
          <div className="grid max-w-3xl grid-cols-1 gap-12">
            {words}
            {parts.length > 0 && (
              // What is folded is found by the browser's own search, and opens then.
              <Accordion multiple defaultValue={parts.slice(0, 1).map(({ id }) => id)}>
                {parts.map(({ id, title, summary, content }) => (
                  <AccordionItem key={id} value={id}>
                    <AccordionTrigger
                      headingLevel={Math.min((props.headingLevel ?? 2) + 1, 6) as 3}
                      className="text-base"
                    >
                      <span className="grid min-w-0 gap-0.5">
                        <span>{title}</span>{" "}
                        <span className="font-normal text-muted-foreground text-sm in-data-panel-open:hidden">
                          {summary}
                        </span>
                      </span>
                    </AccordionTrigger>
                    <AccordionContent>{content}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            )}
            {reasons}
          </div>
        )}
      </Units>
    </Section>
  );
}
