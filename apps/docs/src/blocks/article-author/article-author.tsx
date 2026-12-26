import { cn } from "cn";
import {
  articleDay,
  formatArticleDate,
  Link,
  PersonMedia,
  Section,
  SectionItemTitle,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import { CircleCheckIcon, CircleUserRoundIcon, GlobeIcon, MailIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  type Checker,
  authors as ourAuthors,
  checker as ourChecker,
  labels as ourLabels,
  locale as ourLocale,
  text as ourText,
  type Writer,
} from "./article-author-data";

export interface ArticleAuthorProps extends Omit<SectionProps, "title" | "children"> {
  /** Those who wrote it, one to three. */
  authors?: readonly Writer[];
  title?: ReactNode;
  /** Who has checked it. Shown only with a name, a role and a date. `null` for nobody. */
  checker?: Partial<Checker> | null;
  locale?: string;
  labels?: Partial<typeof ourLabels>;
}

const icons = { website: GlobeIcon, email: MailIcon, profile: CircleUserRoundIcon };

/** Under the portrait on a phone, where it has the whole width, and beside it elsewhere. */
const below = "col-span-full min-w-0 @lg:col-span-1 @lg:col-start-2";

function AboutOne({ writer, more }: { writer: Writer; more: string }) {
  const { id, name, role, text, picture, href, links = [], articles = [] } = writer;
  // Somebody with a name alone gets one line, and no large face beside nothing.
  const isShort = !text && links.length === 0 && articles.length === 0;
  const isSpread = links.length > 0 || articles.length > 0;
  return (
    <li
      className={cn(
        "grid items-center gap-x-4 gap-y-3",
        isShort
          ? "grid-cols-[2.5rem_minmax(0,1fr)]"
          : "grid-cols-[4.5rem_minmax(0,1fr)] @lg:items-start @lg:gap-x-5 @lg:gap-y-2",
      )}
    >
      <PersonMedia
        person={{ id, name, picture }}
        shape="circle"
        className={cn(
          "w-full",
          // As many rows as stand beside it.
          !isShort && (text && isSpread ? "@lg:row-span-3" : "@lg:row-span-2"),
        )}
      />
      <div className={cn("min-w-0", !isShort && "@lg:pt-1")}>
        <SectionItemTitle size="sm">
          {href ? (
            <Link href={href} standalone variant="quiet" tone="default">
              <bdi translate="no">{name}</bdi>
            </Link>
          ) : (
            <bdi translate="no">{name}</bdi>
          )}
        </SectionItemTitle>
        {role && <p className="wrap-break-word text-muted-foreground text-sm">{role}</p>}
      </div>
      {text && <p className={cn(below, "wrap-break-word text-pretty text-sm/6")}>{text}</p>}
      {isSpread && (
        <div className={cn(below, "grid grid-cols-1 gap-3 text-sm")}>
          {links.length > 0 && (
            <ul className="flex min-w-0 list-none flex-wrap gap-x-5 gap-y-1">
              {links.map(({ label, href, kind = "profile" }) => {
                const Icon = icons[kind];
                return (
                  <li key={label} className="min-w-0">
                    <Link href={href} standalone variant="quiet" className="max-w-full">
                      <span className="inline-flex min-w-0 max-w-full items-center gap-1.5">
                        <Icon aria-hidden="true" className="size-4 shrink-0" />
                        <span className="min-w-0">{label}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          {articles.length > 0 && (
            <div className="min-w-0">
              <p aria-hidden="true" className="wrap-break-word font-medium">
                {more}
              </p>
              <ul aria-label={more} className="mt-1 grid list-none grid-cols-1 gap-1">
                {articles.map(({ title, href }) => (
                  <li key={title} className="min-w-0">
                    <Link href={href} standalone variant="quiet">
                      {title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </li>
  );
}

/** Who wrote this: a face, a few lines, where to find them and what else they wrote. */
export function ArticleAuthor({
  authors = ourAuthors,
  title,
  checker = ourChecker,
  locale = ourLocale,
  labels: ownLabels,
  ...props
}: ArticleAuthorProps) {
  const labels = { ...ourLabels, ...ownLabels };
  if (authors.length === 0) return null;
  const { name, role, date, href } = checker ?? {};
  const day = date && articleDay(date);
  return (
    <Section spacing="sm" width="sm" render={<aside />} {...props}>
      <div className="border-border border-y py-6">
        <SectionTitle size="sm" className="font-medium text-base text-muted-foreground">
          {title ?? (authors.length > 1 ? labels.titleOfSeveral : ourText.title)}
        </SectionTitle>
        <ul className="mt-4 grid list-none grid-cols-1 gap-8">
          {authors.map((writer) => (
            <AboutOne key={writer.id} writer={writer} more={labels.more(writer.name)} />
          ))}
        </ul>
        {/* "Checked", but not by whom, as what or when, is worth nothing. */}
        {name && role && day && (
          <p className="mt-6 flex min-w-0 gap-2 border-border border-t pt-4 text-sm">
            <CircleCheckIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" />
            <span className="wrap-break-word min-w-0">
              {labels.checked}{" "}
              {href ? (
                <Link href={href} tone="default">
                  <bdi translate="no">{name}</bdi>
                </Link>
              ) : (
                <bdi translate="no" className="font-medium">
                  {name}
                </bdi>
              )}{" "}
              <span className="text-muted-foreground">
                · <bdi>{role}</bdi> ·{" "}
                <time dateTime={day} suppressHydrationWarning>
                  {formatArticleDate(day, { locale })}
                </time>
              </span>
            </span>
          </p>
        )}
      </div>
    </Section>
  );
}
