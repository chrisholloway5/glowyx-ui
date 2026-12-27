import {
  EmailButton,
  EmailFacts,
  EmailFoot,
  EmailFrame,
  type EmailFrameProps,
  EmailHeading,
  EmailLink,
  EmailLogo,
  EmailSection,
  EmailText,
  formatDate,
  formatDateRange,
} from "glowyx-ui";
import type { ReactNode } from "react";
import {
  type DigestDate,
  type DigestFigure,
  type DigestThing,
  type MailBrand,
  allHref as ourAllHref,
  brand as ourBrand,
  dates as ourDates,
  figures as ourFigures,
  from as ourFrom,
  labels as ourLabels,
  lessHref as ourLessHref,
  links as ourLinks,
  locale as ourLocale,
  reader as ourReader,
  sender as ourSender,
  settings as ourSettings,
  things as ourThings,
  to as ourTo,
  unsubscribe as ourUnsubscribe,
  text,
} from "./email-digest-data";

type Level = 1 | 2 | 3 | 4 | 5 | 6;

export interface EmailDigestProps
  extends Omit<EmailFrameProps, "title" | "preview" | "foot" | "children"> {
  title?: string;
  /** The level of its title: 1 in a mail, and one below your own on a page that shows it. */
  headingLevel?: 1 | 2 | 3 | 4;
  /** What a list of mails shows beside the subject. Default: that which waits, else the first sentence. */
  preview?: string | null;
  /** The first sentence. Default: how much waits, by `labels.summary`. */
  description?: ReactNode;
  reason?: ReactNode;
  reader?: string;
  from?: string;
  to?: string;
  figures?: readonly DigestFigure[];
  things?: readonly DigestThing[];
  /** How many things are shown, so that it is read in a minute. The others are counted. Default `5`. */
  limit?: number;
  allHref?: string | null;
  dates?: readonly DigestDate[];
  lessHref?: string | null;
  unsubscribe?: string;
  settings?: string | null;
  brand?: MailBrand;
  sender?: { name: string; address?: string };
  links?: typeof ourLinks;
  locale?: string;
  labels?: Partial<typeof ourLabels>;
}

/**
 * Whether there is anything to tell. Ask before you send: a mail that says nothing teaches people to leave
 * the next one unread.
 */
export const isWorthSending = ({
  figures = [],
  things = [],
  dates = [],
}: Pick<EmailDigestProps, "figures" | "things" | "dates">): boolean =>
  things.length > 0 || dates.length > 0 || figures.some(({ value }) => value !== 0);

/** The space below a part, in px, so that a heading stands nearer to its own than to the one before. */
const PART = 28;
const THING = 12;

/** A heading, and things below each other: each one a link to itself, and a line on it. */
function Things({
  title,
  level,
  things,
  space,
}: {
  title: string;
  level: Level;
  things: readonly DigestThing[];
  space: number;
}) {
  if (!things.length) return null;
  return (
    <>
      <EmailHeading level={level} size="md" space={THING}>
        {title}
      </EmailHeading>
      {things.map(({ title, detail, href }, at) => (
        <EmailText key={href} space={at < things.length - 1 ? THING : space}>
          <EmailLink href={href}>{title}</EmailLink>
          {detail ? (
            <>
              <br />
              {detail}
            </>
          ) : null}
        </EmailText>
      ))}
    </>
  );
}

/**
 * What happened in some days, the most needed first, for `renderEmail`. It has no hooks and no script, so
 * that a server draws it by itself.
 */
export function EmailDigest({
  title = text.title,
  headingLevel = 1,
  preview,
  description,
  reason = text.reason,
  reader = ourReader,
  from = ourFrom,
  to = ourTo,
  figures = ourFigures,
  things = ourThings,
  limit = 5,
  allHref = ourAllHref,
  dates = ourDates,
  lessHref = ourLessHref,
  unsubscribe = ourUnsubscribe,
  settings = ourSettings,
  brand = ourBrand,
  sender = ourSender,
  links = ourLinks,
  locale = ourLocale,
  labels: ownLabels,
  ...props
}: EmailDigestProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const days =
    from === to
      ? formatDate(from, { locale, dateStyle: "full" })
      : formatDateRange({ start: from, end: to }, { locale, dateStyle: "long" });
  // What waits stands first, and is the last to be left out.
  const waits = things.filter((thing) => thing.waits);
  const ordered = [...waits, ...things.filter((thing) => !thing.waits)];
  // Figures alone tell of a change, too.
  const changes = things.length || figures.filter(({ value }) => value !== 0).length;
  const summary = labels.summary(reader, waits.length, changes - waits.length);
  const first = waits.map(({ title }) => title).join(" · ") || summary;
  // One more takes no more room than the line that counts it.
  const shown = ordered.length === limit + 1 ? ordered : ordered.slice(0, limit);
  const rest = ordered.length - shown.length;
  const waiting = shown.slice(0, waits.length);
  const others = shown.slice(waits.length);
  // The line that counts the others belongs to the things above it.
  const end = rest ? THING : PART;
  const columns = figures.slice(0, 3);
  const below = Math.min(headingLevel + 1, 6) as Level;
  const { name, src, ...logo } = brand;

  return (
    <EmailFrame
      {...props}
      title={`${title}, ${days}`}
      // The days and figures of a page that shows it: a server's own list of languages may be older.
      suppressHydrationWarning
      preview={(preview === undefined ? first : preview) ?? undefined}
      foot={
        <EmailFoot
          sender={sender}
          reason={reason}
          links={links}
          unsubscribe={unsubscribe}
          settings={settings ?? undefined}
          labels={labels}
        />
      }
    >
      <EmailSection padding="lg">
        <EmailLogo name={name} src={src} {...logo} space={24} />
        <EmailHeading level={headingLevel} size="lg" space={4}>
          {title}
        </EmailHeading>
        <EmailText tone="muted" suppressHydrationWarning>
          {days}
        </EmailText>
        {description === null ? null : <EmailText>{description ?? summary}</EmailText>}
        {columns.length ? <Figures figures={columns} locale={locale} /> : null}
        <Things
          title={labels.waiting}
          level={below}
          things={waiting}
          space={others.length ? PART : end}
        />
        <Things title={labels.others} level={below} things={others} space={end} />
        {rest ? (
          <EmailText tone="muted" space={PART}>
            {allHref ? (
              <EmailLink href={allHref}>{labels.more(rest)}</EmailLink>
            ) : (
              labels.more(rest)
            )}
          </EmailText>
        ) : null}
        {dates.length ? (
          <>
            <EmailHeading level={below} size="md" space={8}>
              {labels.next}
            </EmailHeading>
            <EmailFacts
              space={PART - 4}
              facts={dates.map(({ title, at, href }) => ({
                label: formatDate(at, {
                  locale,
                  parts: {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                    ...(at.includes("T") && { hour: "numeric", minute: "2-digit" }),
                  },
                }),
                value: href ? <EmailLink href={href}>{title}</EmailLink> : title,
              }))}
            />
          </>
        ) : null}
        {allHref ? <EmailButton href={allHref}>{labels.open(title)}</EmailButton> : null}
        {lessHref ? (
          <EmailText size="sm" tone="muted">
            {labels.often} <EmailLink href={lessHref}>{labels.less}</EmailLink>
          </EmailText>
        ) : null}
      </EmailSection>
    </EmailFrame>
  );
}

/**
 * Up to three figures beside each other, on a phone too: below each other they would push down what waits.
 * So this is a table and no Email Columns.
 */
function Figures({ figures, locale }: { figures: readonly DigestFigure[]; locale: string }) {
  // A long number would break in the middle on a phone, so it is "1.2m".
  const write = (value: number) =>
    new Intl.NumberFormat(locale, {
      notation: Math.abs(value) < 10_000 ? "standard" : "compact",
      maximumFractionDigits: 1,
    }).format(value);
  return (
    <table
      role="presentation"
      width="100%"
      cellPadding={0}
      cellSpacing={0}
      border={0}
      style={{ tableLayout: "fixed" }}
    >
      <tbody>
        <tr>
          {figures.map(({ value, label }) => (
            <td
              key={label}
              style={{ paddingTop: "4px", paddingInlineEnd: "8px", verticalAlign: "top" }}
            >
              {/* The text version has each in one line. */}
              <EmailText
                size="sm"
                space={PART}
                data-email-text={`${write(value)} ${label}`}
                suppressHydrationWarning
              >
                <strong suppressHydrationWarning style={{ fontSize: "24px", lineHeight: "32px" }}>
                  {write(value)}
                </strong>
                <br />
                {label}
              </EmailText>
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}
