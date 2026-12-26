import { cn } from "cn";
import {
  Badge,
  buttonVariants,
  formatDate,
  Section,
  SectionActions,
  SectionDescription,
  SectionEyebrow,
  SectionHeader,
  SectionItemTitle,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import { ArrowUpRightIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  type Note,
  labels as ourLabels,
  locale as ourLocale,
  more as ourMore,
  notes as ourNotes,
  period as ourPeriod,
  text,
} from "./blog-list-data";

export interface BlogListProps extends Omit<SectionProps, "title" | "children"> {
  /** Date, title and a sentence, or one line for each, or the most read with large figures. */
  look?: "lines" | "compact" | "ranked";
  eyebrow?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  notes?: readonly Note[];
  /** How many are shown. Default: all, and the first five of a ranking. */
  max?: number;
  /** What a ranking has counted: "Read most this week". */
  period?: string;
  more?: { label: string; href: string } | null;
  locale?: string;
  labels?: Partial<typeof ourLabels>;
}

function Title({ note, labels, small }: { note: Note; labels: typeof ourLabels; small?: boolean }) {
  const { title, href, site, lang, isNew } = note;
  return (
    <SectionItemTitle className={cn("min-w-0", small && "text-base font-medium leading-6")}>
      <a
        href={href}
        // The whole line can be pressed, and a title that somebody has read steps back.
        className="underline-offset-4 after:absolute after:inset-0 after:rounded-md visited:text-muted-foreground focus-visible:outline-hidden focus-visible:after:outline-(length:--glowyx-ring-width,3px) focus-visible:after:outline-ring group-hover/note:underline"
      >
        <span lang={lang}>{title}</span>{" "}
        {site && (
          <span className="font-normal text-muted-foreground">
            {labels.site(site)}
            <ArrowUpRightIcon
              aria-hidden="true"
              className="ms-0.5 inline size-[1em] align-[-0.125em] rtl:-scale-x-100"
            />
          </span>
        )}
      </a>
      {isNew && (
        <Badge variant="secondary" className="ms-2.5 align-[0.125em]">
          {labels.new}
        </Badge>
      )}
    </SectionItemTitle>
  );
}

/** Notes and articles as words and dates alone, without a picture at any width. */
export function BlogList({
  look = "lines",
  eyebrow,
  title = text.title,
  description = text.description,
  notes = ourNotes,
  max = look === "ranked" ? 5 : undefined,
  period = ourPeriod,
  more = ourMore,
  locale = ourLocale,
  labels: ownLabels,
  ...props
}: BlogListProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const shown = notes.slice(0, max);
  const day = ({ date }: Note) => (
    <time dateTime={date} suppressHydrationWarning>
      {formatDate(date, { locale, dateStyle: "medium" })}
    </time>
  );

  return (
    <Section width="md" {...props}>
      <SectionHeader>
        {eyebrow && <SectionEyebrow>{eyebrow}</SectionEyebrow>}
        <SectionTitle>{title}</SectionTitle>
        {look === "ranked" ? (
          <SectionDescription>{period}</SectionDescription>
        ) : (
          description && <SectionDescription>{description}</SectionDescription>
        )}
      </SectionHeader>

      {shown.length === 0 && <p className="text-muted-foreground">{labels.none}</p>}

      {shown.length > 0 && look === "lines" && (
        <ul className="m-0 list-none border-border border-b p-0">
          {shown.map((note) => (
            <li
              key={`${note.href} ${note.title}`}
              className="group/note relative grid grid-cols-1 gap-y-1.5 border-border border-t py-6 @2xl:grid-cols-[7.5rem_minmax(0,1fr)] @2xl:gap-x-10 @2xl:py-7"
            >
              <Title note={note} labels={labels} />
              {note.summary && (
                <p
                  lang={note.lang}
                  className="max-w-prose text-pretty text-muted-foreground @2xl:col-start-2"
                >
                  {note.summary}
                </p>
              )}
              {/* After the title in the page, and before it on the screen. */}
              <p className="order-first flex flex-wrap gap-x-3 text-muted-foreground text-sm/6 tabular-nums @2xl:col-start-1 @2xl:row-span-2 @2xl:row-start-1 @2xl:flex-col @2xl:pt-0.5">
                {day(note)}
                {note.minutes !== undefined && <span>{labels.minutes(note.minutes)}</span>}
              </p>
            </li>
          ))}
        </ul>
      )}

      {shown.length > 0 && look === "compact" && (
        <ul className="m-0 list-none p-0">
          {shown.map((note) => (
            <li
              key={`${note.href} ${note.title}`}
              className="group/note relative flex min-w-0 items-baseline gap-x-3 py-2.5"
            >
              <Title note={note} labels={labels} small />
              {/* A title that takes two lines leaves them no room. */}
              <span
                aria-hidden="true"
                className="min-w-0 flex-1 border-border border-b-2 border-dotted"
              />
              <p className="shrink-0 text-muted-foreground text-sm tabular-nums">{day(note)}</p>
            </li>
          ))}
        </ul>
      )}

      {shown.length > 0 && look === "ranked" && (
        // The figures are the list's own, so a screen reader says them too.
        <ol className="m-0 list-outside list-decimal ps-13 marker:font-(--glowyx-heading-weight,800) marker:text-4xl marker:text-primary marker:tabular-nums @2xl:ps-16 @2xl:marker:text-5xl">
          {shown.map((note) => (
            <li key={`${note.href} ${note.title}`} className="group/note relative py-4 @2xl:py-5">
              <Title note={note} labels={labels} />
              {note.summary && (
                <p lang={note.lang} className="mt-1 max-w-prose text-pretty text-muted-foreground">
                  {note.summary}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}

      {more && shown.length > 0 && (
        <SectionActions className="mt-8 @2xl:mt-10">
          <a href={more.href} className={buttonVariants({ variant: "outline", size: "lg" })}>
            {more.label}
          </a>
        </SectionActions>
      )}
    </Section>
  );
}
