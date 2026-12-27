import {
  buttonVariants,
  CopyButton,
  Hero,
  HeroActions,
  HeroCopy,
  type HeroProps,
  HeroText,
  HeroTitle,
  LocalTime,
  ScrollRow,
  ScrollRowItem,
  ScrollRowViewport,
  Status,
} from "glowyx-ui";
import { type CSSProperties, type ReactNode, useId } from "react";
import {
  type HeroPiece,
  action as ourAction,
  availability as ourAvailability,
  email as ourEmail,
  labels as ourLabels,
  locale as ourLocale,
  pieces as ourPieces,
  place as ourPlace,
  portrait as ourPortrait,
  text,
} from "./hero-portfolio-data";

export interface HeroPortfolioProps extends Omit<HeroProps, "title" | "children"> {
  /** `2` for a page that has its h1 already. */
  headingLevel?: 1 | 2;
  name?: ReactNode;
  portrait?: ReactNode;
  /** One sentence in the first person that says what you do. */
  title?: ReactNode;
  description?: ReactNode;
  availability?: { text: string; isFree: boolean } | null;
  place?: { name: string; timeZone: string } | null;
  action?: { label: string; href: string } | null;
  email?: string | null;
  /** They stand in a row that runs out at the page's edge and scrolls. */
  pieces?: readonly HeroPiece[];
  locale?: string;
  labels?: Partial<typeof ourLabels>;
}

/** The first look at somebody's own site: who, what, free from when, and the newest work. */
export function HeroPortfolio({
  headingLevel = 1,
  name = text.name,
  portrait = ourPortrait,
  title = text.title,
  description = text.description,
  availability = ourAvailability,
  place = ourPlace,
  action = ourAction,
  email = ourEmail,
  pieces = ourPieces,
  locale = ourLocale,
  labels: ownLabels,
  ...props
}: HeroPortfolioProps) {
  const titleId = useId();
  const labels = { ...ourLabels, ...ownLabels };

  return (
    <Hero align="start" size="lg" aria-labelledby={titleId} {...props}>
      <div className="flex min-w-0 flex-wrap items-center gap-x-8 gap-y-3 text-sm">
        <p className="me-auto flex min-w-0 items-center gap-3 font-medium text-base">
          {portrait && (
            <span className="size-12 shrink-0 overflow-hidden rounded-full bg-muted *:size-full *:object-cover">
              {portrait}
            </span>
          )}
          <span className="min-w-0">{name}</span>
        </p>
        {place && (
          <p className="wrap-anywhere flex min-w-0 flex-wrap gap-x-2 text-muted-foreground">
            {place.name}
            <LocalTime
              live
              timeZone={place.timeZone}
              showZone="never"
              locale={locale}
              className="text-foreground tabular-nums"
            />
          </p>
        )}
        {availability && (
          <Status tone={availability.isFree ? "success" : "default"}>{availability.text}</Status>
        )}
      </div>

      <HeroCopy className="max-w-5xl">
        <HeroTitle id={titleId} headingLevel={headingLevel}>
          {title}
        </HeroTitle>
        {description && <HeroText>{description}</HeroText>}
        {(action || email) && (
          <HeroActions className="gap-x-6">
            {action && (
              <a href={action.href} className={buttonVariants({ size: "lg" })}>
                {action.label}
              </a>
            )}
            {email && (
              <span className="inline-flex min-w-0 max-w-full items-center gap-1">
                <a
                  href={`mailto:${email}`}
                  translate="no"
                  className="wrap-anywhere min-w-0 rounded-sm py-2 font-medium underline decoration-border underline-offset-4 transition-colors duration-150 hover:decoration-current focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring motion-reduce:transition-none"
                >
                  {email}
                </a>
                <CopyButton
                  value={email}
                  label={labels.copy}
                  copiedLabel={labels.copied}
                  errorLabel={labels.notCopied}
                />
              </span>
            )}
          </HeroActions>
        )}
      </HeroCopy>

      {pieces.length > 0 && (
        <ScrollRow
          label={labels.work}
          arrows="none"
          fade={false}
          scrollbar
          snap="start"
          // From the page's text to the window's edge, and back to the text at the end of the row.
          bleed="max(var(--glowyx-hero-gutter),(100cqi - var(--glowyx-width-page,72rem))/2)"
          className="mt-5.5 mb-4 @2xl:[--glowyx-scroll-row-gap:1.5rem] @5xl:mt-9.5"
        >
          <ScrollRowViewport aria-label={labels.work} className="items-end">
            {pieces.map(({ title: work, detail, href, picture, ratio }) => (
              <ScrollRowItem
                key={work}
                // The same area for each, whatever its shape: so none is louder than the others.
                style={{ "--piece": Math.sqrt(ratio), "--ratio": ratio } as CSSProperties}
                className="w-[calc(var(--piece)*clamp(12rem,27cqi,22rem))]"
              >
                <a
                  href={href}
                  className="group/piece block rounded-lg focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:outline-offset-2"
                >
                  <span className="block aspect-(--ratio) overflow-hidden rounded-lg bg-muted *:size-full *:object-cover">
                    {picture}
                  </span>
                  <span className="wrap-anywhere mt-3 flex min-w-0 flex-wrap justify-between gap-x-3 text-sm leading-6">
                    <span className="font-medium underline-offset-4 group-hover/piece:underline">
                      {work}
                    </span>
                    {detail && <span className="text-muted-foreground">{detail}</span>}
                  </span>
                </a>
              </ScrollRowItem>
            ))}
          </ScrollRowViewport>
        </ScrollRow>
      )}
    </Hero>
  );
}
