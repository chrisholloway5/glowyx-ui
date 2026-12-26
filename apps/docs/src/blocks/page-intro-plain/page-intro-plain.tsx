import { cn } from "cn";
import {
  type BreadcrumbsEntry,
  BreadcrumbsTrail,
  buttonVariants,
  formatDate,
  GridPattern,
  Hero,
  type HeroProps,
  HeroText,
  HeroTitle,
  type PlainDate,
} from "glowyx-ui";
import { type ReactNode, useId } from "react";
import {
  labels as ourLabels,
  locale as ourLocale,
  picture as ourPicture,
  trail as ourTrail,
  text,
} from "./page-intro-plain-data";

export interface PageIntroPlainProps extends Omit<HeroProps, "title" | "children" | "tone"> {
  /** The ground. `picture` lies under a veil that keeps the words readable on any photograph. */
  look?: "muted" | "plain" | "pattern" | "picture";
  /** The way to this page. An empty list keeps its line, so that titles stand level on all pages; `null` doesn't. */
  trail?: readonly BreadcrumbsEntry[] | null;
  /** `2` on a page that has its h1 already. */
  headingLevel?: 1 | 2;
  title?: ReactNode;
  description?: ReactNode;
  /** The day of the last change: "2026-03-14". */
  date?: PlainDate | null;
  action?: { label: string; href: string } | null;
  picture?: ReactNode;
  locale?: string;
  labels?: Partial<typeof ourLabels>;
}

const tones = {
  muted: "muted",
  plain: "default",
  pattern: "default",
  picture: "over-media",
} as const;

/** The pattern keeps off the words: it fills the end of a wide page, and on a phone the corner above them. */
const corner =
  "mask-[radial-gradient(farthest-side_at_100%_0%,#000_20%,transparent)] rtl:mask-[radial-gradient(farthest-side_at_0%_0%,#000_20%,transparent)] @2xl:mask-[linear-gradient(to_left,#000_20%,transparent_60%)] @2xl:rtl:mask-[linear-gradient(to_right,#000_20%,transparent_60%)]";

/** The top of an inside page: where people are, its title and one sentence. */
export function PageIntroPlain({
  look = "muted",
  align = "start",
  trail = ourTrail,
  headingLevel = 1,
  title = text.title,
  description = text.description,
  date = null,
  action = text.action,
  picture = ourPicture,
  locale = ourLocale,
  labels: ownLabels,
  className,
  ...props
}: PageIntroPlainProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const titleId = useId();
  const centred = align === "center";
  const parent = trail
    ?.slice(0, -1)
    .reverse()
    .find(({ href }) => href);

  return (
    <Hero
      align={align}
      size="sm"
      tone={tones[look]}
      aria-labelledby={titleId}
      className={cn(look !== "picture" && "border-border border-b", className)}
      {...props}
    >
      {look === "pattern" && (
        <GridPattern speed={0} quiet={centred} className={cn("-z-10", !centred && corner)} />
      )}
      {look === "picture" && (
        <div aria-hidden="true" className="absolute inset-0 -z-10 *:size-full *:object-cover">
          {picture}
        </div>
      )}
      <div
        className={cn(
          "grid min-w-0 grid-cols-1 gap-x-12",
          trail && "grid-rows-[minmax(2rem,auto)]",
          centred
            ? "justify-items-center text-center"
            : "justify-items-start @2xl:grid-cols-[minmax(0,1fr)_auto]",
          // Grey words are too faint on a picture.
          look === "picture" && "[--muted-foreground:var(--foreground)]",
        )}
      >
        {trail && trail.length > 0 && (
          <BreadcrumbsTrail
            items={trail}
            aria-label={labels.trail}
            moreLabel={labels.more}
            backLabel={parent && labels.back(parent.label)}
            className={cn("col-span-full", centred && "[&_ol]:justify-center")}
          />
        )}
        <HeroTitle
          id={titleId}
          headingLevel={headingLevel}
          className={cn("row-start-2", trail && "mt-3")}
        >
          {title}
        </HeroTitle>
        {description && <HeroText className="row-start-3 mt-3">{description}</HeroText>}
        {date && (
          <p className="row-start-4 mt-4 text-muted-foreground text-sm">
            {labels.changed}{" "}
            <time dateTime={date}>{formatDate(date, { locale, dateStyle: "long" })}</time>
          </p>
        )}
        {action && (
          <a
            href={action.href}
            className={cn(
              buttonVariants({ size: "lg" }),
              "row-start-5 mt-6",
              // On a phone a long label, or large text, takes two lines.
              "@max-2xl:wrap-anywhere @max-2xl:h-auto @max-2xl:min-h-11 @max-2xl:max-w-full @max-2xl:whitespace-normal @max-2xl:py-2 @max-2xl:text-center",
              // At the end of the title's first line.
              !centred && "@2xl:col-start-2 @2xl:row-start-2",
              !centred && (trail ? "@2xl:mt-3" : "@2xl:mt-0"),
            )}
          >
            {action.label}
          </a>
        )}
      </div>
    </Hero>
  );
}
