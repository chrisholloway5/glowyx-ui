import { cn } from "cn";
import {
  type BreadcrumbsEntry,
  BreadcrumbsTrail,
  buttonVariants,
  Hero,
  HeroActions,
  type HeroProps,
  HeroText,
  HeroTitle,
  Link,
} from "glowyx-ui";
import { type ReactNode, useId } from "react";
import {
  type IntroFact,
  action as ourAction,
  facts as ourFacts,
  labels as ourLabels,
  picture as ourPicture,
  trail as ourTrail,
  text,
} from "./page-intro-facts-data";

export interface PageIntroFactsProps extends Omit<HeroProps, "title" | "children" | "align"> {
  /** `2` on a page that has its h1 already. */
  headingLevel?: 1 | 2;
  /** The way to this page. */
  trail?: readonly BreadcrumbsEntry[] | null;
  title?: ReactNode;
  description?: ReactNode;
  action?: { label: string; href: string } | null;
  facts?: readonly IntroFact[];
  picture?: ReactNode;
  labels?: Partial<typeof ourLabels>;
}

/** The lines of a fact's value, without the empty ones. */
const linesOf = ({ value }: IntroFact) =>
  (Array.isArray(value) ? (value as readonly ReactNode[]) : [value as ReactNode]).filter(
    (line) => line !== undefined && line !== null && line !== false && line !== "",
  );

/** The top of a page about one thing: its title at the start, and at the end the facts to compare it by. */
export function PageIntroFacts({
  headingLevel = 1,
  trail = ourTrail,
  title = text.title,
  description = text.description,
  action = ourAction,
  facts = ourFacts,
  picture = ourPicture,
  labels: ownLabels,
  ...props
}: PageIntroFactsProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const titleId = useId();
  const parent = trail
    ?.slice(0, -1)
    .reverse()
    .find(({ href }) => href);
  const known = facts
    .map((fact) => ({ ...fact, lines: linesOf(fact) }))
    .filter(({ lines }) => lines.length > 0);

  return (
    <Hero align="start" size="sm" aria-labelledby={titleId} {...props}>
      <div className="grid min-w-0 grid-cols-1 gap-y-8 @2xl:gap-y-12 @5xl:grid-cols-12 @5xl:gap-x-16">
        <div className="min-w-0 @5xl:col-span-7">
          {trail && trail.length > 0 && (
            <BreadcrumbsTrail
              items={trail}
              aria-label={labels.trail}
              moreLabel={labels.more}
              backLabel={parent && labels.back(parent.label)}
              className="mb-3"
            />
          )}
          <HeroTitle
            id={titleId}
            headingLevel={headingLevel}
            className="group-data-[size=sm]/hero:text-[length:calc(clamp(2rem,1.5rem_+_2.4cqi,3.25rem)*var(--glowyx-type-scale,1)*var(--glowyx-type-base,1))] group-data-[size=sm]/hero:leading-[calc(1.1+var(--glowyx-text-leading-extra,var(--glowyx-script-room,0)))]"
          >
            {title}
          </HeroTitle>
          {description && <HeroText>{description}</HeroText>}
          {action && (
            <HeroActions className="mt-6">
              <a href={action.href} className={buttonVariants({ size: "lg" })}>
                {action.label}
              </a>
            </HeroActions>
          )}
        </div>
        {picture && (
          <div className="aspect-4/3 overflow-hidden rounded-xl bg-muted *:size-full *:object-cover @2xl:order-last @2xl:aspect-21/9 @5xl:col-span-full">
            {picture}
          </div>
        )}
        {known.length > 0 && (
          <dl
            className={cn(
              // The longest term sets the column for all of them.
              "m-0 grid grid-cols-[fit-content(45%)_minmax(0,1fr)] gap-x-6 self-end border-border border-t",
              "@2xl:@max-5xl:grid-cols-2 @2xl:@max-5xl:gap-x-10 @2xl:@max-5xl:border-t-0",
              "@5xl:col-span-5",
            )}
          >
            {known.map(({ term, href, lines }) => (
              <div
                key={term}
                className="col-span-full grid grid-cols-subgrid items-baseline border-border border-b py-3 @2xl:@max-5xl:col-span-1 @2xl:@max-5xl:flex @2xl:@max-5xl:flex-col @2xl:@max-5xl:gap-0.5 @2xl:@max-5xl:border-t @2xl:@max-5xl:border-b-0"
              >
                <dt className="wrap-anywhere min-w-0 text-muted-foreground text-sm/6">{term}</dt>
                {lines.map((line, index) => (
                  <dd
                    // biome-ignore lint/suspicious/noArrayIndexKey: the lines of a value have no other name.
                    key={index}
                    className="wrap-anywhere col-start-2 m-0 min-w-0 font-medium"
                  >
                    {href ? <Link href={href}>{line}</Link> : line}
                  </dd>
                ))}
              </div>
            ))}
          </dl>
        )}
      </div>
    </Hero>
  );
}
