import {
  type InstantLike,
  Link,
  type Person,
  PersonMedia,
  SampleNotice,
  Section,
  SectionDescription,
  SectionItemTitle,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import { ArrowLeftIcon } from "lucide-react";
import { type ReactNode, useId } from "react";
import {
  type Job,
  back as ourBack,
  company as ourCompany,
  contact as ourContact,
  files as ourFiles,
  job as ourJob,
  labels as ourLabels,
  locale as ourLocale,
  needs as ourNeeds,
  offers as ourOffers,
  paper as ourPaper,
  people as ourPeople,
  questions as ourQuestions,
  similar as ourSimilar,
  steps as ourSteps,
  timeZone as ourTimeZone,
  wishes as ourWishes,
  work as ourWork,
} from "./job-page-data";
import { JobPageForm } from "./job-page-form";
import {
  JobPageApply,
  JobPageBar,
  JobPageClosed,
  JobPageSchema,
  JobPageUntil,
} from "./job-page-parts";
import { fill, payOf } from "./job-page-words";

export interface JobPageProps extends Omit<SectionProps, "title" | "children"> {
  job?: Job;
  company?: typeof ourCompany;
  back?: { label: string; href: string } | null;
  work?: typeof ourWork;
  needs?: readonly string[];
  wishes?: readonly string[];
  offers?: typeof ourOffers;
  steps?: typeof ourSteps;
  people?: typeof ourPeople;
  contact?: typeof ourContact;
  questions?: typeof ourQuestions;
  files?: typeof ourFiles;
  /** Shown once this one is closed. */
  similar?: typeof ourSimilar;
  /** Stands on paper alone. */
  paper?: string | null;
  /** The page's own address, for search engines. */
  url?: string;
  /** A form of your own in place of ours, or ours with an `onSend` of its own. */
  form?: ReactNode;
  timeZone?: string;
  /** The time on your server, so that its HTML has no form for a job that is closed. */
  now?: InstantLike;
  locale?: string;
  labels?: Partial<typeof ourLabels>;
}

/** One job: what one does, what it pays, until when, and a form that asks for five things. */
export function JobPage({
  job = ourJob,
  company = ourCompany,
  back = ourBack,
  work = ourWork,
  needs = ourNeeds,
  wishes = ourWishes,
  offers = ourOffers,
  steps = ourSteps,
  people = ourPeople,
  contact = ourContact,
  questions = ourQuestions,
  files = ourFiles,
  similar = ourSimilar,
  paper = ourPaper,
  url,
  form,
  timeZone = ourTimeZone,
  now,
  locale = ourLocale,
  labels: ownLabels,
  headingLevel = 1,
  ...props
}: JobPageProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const factsId = useId();
  const opening = { job, timeZone, now, labels: ownLabels };
  const pay = payOf(job.pay, labels, locale);
  if (!pay) warnAboutPay(job.title);
  const facts: readonly (readonly [string, ReactNode])[] = [
    [labels.where, job.where],
    [labels.pay, pay],
    [labels.hours, job.hours],
    [labels.starts, job.starts],
    [labels.contract, job.contract],
    [labels.until, <JobPageUntil key="until" {...opening} locale={locale} />],
  ];

  const hasText = [work, needs, wishes, offers, steps, people].some(({ length }) => length > 0);

  return (
    <Section headingLevel={headingLevel} spacing="sm" {...props}>
      <JobPageSchema
        job={job}
        timeZone={timeZone}
        now={now}
        company={company}
        url={url}
        description={textOf([
          [null, [job.about]],
          [labels.work, work.map(({ when, what }) => `${when}: ${what}`)],
          [labels.needs, needs],
          [labels.wishes, wishes],
          [
            labels.offers,
            offers.map(({ label, text }) => [label, text].filter(Boolean).join(". ")),
          ],
        ])}
      />
      <div className="min-w-0">
        <header className="min-w-0">
          {back && (
            <Link
              href={back.href}
              standalone
              variant="quiet"
              tone="muted"
              className="mb-6 print:hidden"
            >
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <ArrowLeftIcon aria-hidden="true" className="size-4 shrink-0 rtl:-scale-x-100" />
                <span className="min-w-0">{back.label}</span>
              </span>
            </Link>
          )}
          <p className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-medium">
            <span className="min-w-0">{company.name}</span>
            {job.sample && <SampleNotice>{labels.sample}</SampleNotice>}
          </p>
          <SectionTitle className="max-w-[24ch] text-balance text-4xl/[1.1] tracking-[-0.03em] @2xl:text-5xl/[1.08] @5xl:text-6xl/[1.05] print:text-3xl">
            {job.title}
          </SectionTitle>
          {job.about && (
            <SectionDescription className="max-w-[58ch] @5xl:text-xl/8 print:text-base/6">
              {job.about}
            </SectionDescription>
          )}
        </header>
        <div className="mt-10 grid min-w-0 grid-cols-1 gap-x-8 gap-y-12 border-foreground border-t pt-8 @5xl:mt-16 @5xl:grid-cols-12 print:mt-4 print:gap-y-4 print:pt-4">
          <div className="min-w-0 @5xl:col-span-7">
            <JobPageClosed {...opening} locale={locale} similar={similar} />
            <SectionItemTitle id={factsId} className="sr-only">
              {labels.facts}
            </SectionItemTitle>
            <dl
              aria-labelledby={factsId}
              className="m-0 grid grid-cols-[fit-content(35%)_minmax(0,1fr)] gap-x-6 @2xl:grid-cols-2 @2xl:gap-x-8"
            >
              {facts
                .filter(([, value]) => value)
                .map(([term, value]) => (
                  <div
                    key={term}
                    className="col-span-full grid grid-cols-subgrid items-baseline border-border border-t py-3 first:border-t-0 first:pt-0 @2xl:col-span-1 @2xl:block @2xl:nth-2:border-t-0 @2xl:nth-2:pt-0 print:py-1.5"
                  >
                    <dt className="wrap-anywhere min-w-0 text-muted-foreground text-sm/6">
                      {term}
                    </dt>
                    <dd
                      className="wrap-anywhere m-0 min-w-0 text-pretty font-medium"
                      suppressHydrationWarning
                    >
                      {value}
                    </dd>
                  </div>
                ))}
            </dl>
            {hasText && (
              <div className="mt-12 grid min-w-0 grid-cols-1 gap-10 @5xl:mt-16 @5xl:gap-12 print:mt-4 print:gap-4">
                {work.length > 0 && (
                  <Part title={labels.work}>
                    <dl className="m-0 grid grid-cols-1 gap-y-4 @2xl:grid-cols-[fit-content(30%)_minmax(0,1fr)] @2xl:gap-x-8 print:gap-y-1">
                      {work.map(({ when, what }) => (
                        <div
                          key={when}
                          className="@2xl:col-span-full @2xl:grid @2xl:grid-cols-subgrid"
                        >
                          <dt className="min-w-0 font-medium">{when}</dt>
                          <dd className="m-0 min-w-0 text-pretty">{what}</dd>
                        </div>
                      ))}
                    </dl>
                  </Part>
                )}
                {needs.length > 0 && (
                  <Part title={labels.needs}>
                    <Lines lines={needs} />
                  </Part>
                )}
                {wishes.length > 0 && (
                  <Part title={labels.wishes}>
                    <Lines lines={wishes} />
                  </Part>
                )}
                {offers.length > 0 && (
                  <Part title={labels.offers}>
                    <dl className="m-0 grid grid-cols-1 gap-x-8 gap-y-5 @2xl:grid-cols-2 print:gap-y-1">
                      {offers.map(({ label, text }) => (
                        <div key={label} className="min-w-0">
                          <dt className="font-medium">{label}</dt>
                          {text && (
                            <dd className="m-0 mt-1 text-pretty text-muted-foreground">{text}</dd>
                          )}
                        </div>
                      ))}
                    </dl>
                  </Part>
                )}
                {steps.length > 0 && (
                  <Part title={labels.steps}>
                    <ol className="m-0 list-none p-0 [counter-reset:step]">
                      {steps.map(({ title, text }) => (
                        <li
                          key={title}
                          className="relative ps-10 pb-5 [counter-increment:step] before:absolute before:start-0 before:text-muted-foreground before:tabular-nums before:content-[counter(step)] last:pb-0 print:pb-1"
                        >
                          <p className="font-medium">{title}</p>
                          <p className="mt-1 text-pretty text-muted-foreground">{text}</p>
                        </li>
                      ))}
                    </ol>
                  </Part>
                )}
                {people.length > 0 && (
                  <Part title={labels.people}>
                    <ul className="m-0 grid list-none grid-cols-1 gap-x-8 gap-y-5 p-0 @2xl:grid-cols-2 print:gap-y-1">
                      {people.map((person) => (
                        <li key={person.name} className="flex min-w-0 items-center gap-4">
                          <Face {...person} />
                        </li>
                      ))}
                    </ul>
                  </Part>
                )}
              </div>
            )}
          </div>
          <div className="min-w-0 self-start @5xl:col-span-4 @5xl:col-start-9 @5xl:[@media(min-height:36rem)]:sticky @5xl:[@media(min-height:36rem)]:top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+2rem)]">
            <JobPageApply {...opening} />
            <div className="flex min-w-0 items-center gap-4">
              <Face {...contact} />
            </div>
            <p className="mt-4 text-pretty print:mt-1">{labels.ask}</p>
            <ul className="wrap-anywhere m-0 mt-1 list-none p-0">
              {contact.phone && (
                <li>
                  <Link href={`tel:${contact.phone.replace(/[^+\d]/g, "")}`} standalone>
                    {fill(labels.call, { phone: contact.phone })}
                  </Link>
                </li>
              )}
              <li>
                <Link href={`mailto:${contact.email}`} standalone>
                  {contact.email}
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <JobPageBar {...opening} short={pay} />
      </div>
      {form ?? (
        <JobPageForm
          {...opening}
          contact={{ name: contact.name, email: contact.email }}
          questions={questions}
          files={files}
          headingLevel={Math.min(headingLevel + 1, 6) as 2}
          locale={locale}
        />
      )}
      {paper && (
        <p className="mt-4 hidden border-foreground border-t pt-3 text-sm print:block">{paper}</p>
      )}
    </Section>
  );
}

/** One part of the text, below a line of its own. */
function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-w-0 border-border border-t pt-6 print:pt-2 print:text-sm/5">
      <SectionItemTitle className="mb-4 text-2xl/8 tracking-tight print:mb-1 print:break-after-avoid print:text-lg">
        {title}
      </SectionItemTitle>
      {children}
    </div>
  );
}

function Lines({ lines }: { lines: readonly string[] }) {
  return (
    <ul className="m-0 flex max-w-[62ch] list-disc flex-col gap-2 ps-5 marker:text-muted-foreground print:gap-0">
      {lines.map((line) => (
        <li key={line} className="min-w-0 text-pretty ps-1">
          {line}
        </li>
      ))}
    </ul>
  );
}

function Face({
  name,
  role,
  picture,
}: {
  name: string;
  role?: string;
  picture?: Person["picture"];
}) {
  return (
    <>
      {picture && (
        <PersonMedia
          person={{ id: name, name, picture }}
          ratio="1/1"
          className="w-14 shrink-0 rounded-full print:hidden"
        />
      )}
      <div className="wrap-anywhere min-w-0">
        <p className="font-medium">{name}</p>
        {role && <p className="text-muted-foreground text-sm/5">{role}</p>}
      </div>
    </>
  );
}

const plain = (text: string) =>
  text.replace(/[<>&]/g, (sign) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[sign] ?? sign);

/** The whole text as search engines want it: with its headings and lists, in one line of HTML. */
const textOf = (parts: readonly (readonly [string | null, readonly string[]])[]) =>
  parts
    .filter(([, lines]) => lines.some(Boolean))
    .map(([title, lines]) =>
      title === null
        ? lines.map((line) => `<p>${plain(line)}</p>`).join("")
        : `<h2>${plain(title)}</h2><ul>${lines.map((line) => `<li>${plain(line)}</li>`).join("")}</ul>`,
    )
    .join("");

/** What a bundler puts in: this file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const warned = new Set<string>();

/** Says once that a job doesn't say what it pays. */
function warnAboutPay(title: string): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  if (warned.has(title)) return;
  warned.add(title);
  console.warn(
    `JobPage: "${title}" doesn't say what it pays. Applicants look for that first, and in the EU they have a right to know it before the first talk.`,
  );
}
