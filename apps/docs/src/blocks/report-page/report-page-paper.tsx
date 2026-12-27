import { Link, Stat, StatChange, StatLabel, Status, StatValue, Watermark } from "glowyx-ui";
import type { ReactNode, RefObject } from "react";
import type { ChapterId, ChartId, labels as ourLabels, Report, Week } from "./report-page-data";
import { MoneyTable, RepairsTable, WeeksChart } from "./report-page-exhibits";
import type { Loaded } from "./report-page-load";
import { changeOf, percent, totalOf, type Writer, wholeMoney } from "./report-page-write";

/** The chapters that a report has, in their order. What the server left out has none. */
export function chaptersOf(report: Report): ChapterId[] {
  const has: Record<ChapterId, boolean> = {
    summary: true,
    visits: report.visits !== undefined,
    money: report.income !== undefined && report.costs !== undefined,
    heat: report.heat !== undefined,
    repairs: report.repairs !== undefined,
    outlook: (report.outlook ?? []).length > 0,
  };
  return (Object.keys(has) as ChapterId[]).filter((id) => has[id]);
}

export interface PaperProps {
  report: Report;
  title: string;
  titleRef: RefObject<HTMLHeadingElement | null>;
  headingLevel: 1 | 2;
  /** Stands before the id of each chapter. */
  prefix: string;
  charts: Readonly<Record<ChartId, Loaded<readonly Week[]>>>;
  /** The address of this report, once the browser knows it. */
  href: string;
  fileName: string;
  labels: typeof ourLabels;
  write: Writer;
  locale: string;
  currency: string;
}

/** The report itself: what is printed. */
export function Paper({
  report,
  title,
  titleRef,
  headingLevel,
  prefix,
  charts,
  href,
  fileName,
  labels,
  write,
  locale,
  currency,
}: PaperProps) {
  const Title = `h${headingLevel}` as "h1";
  const Heading = `h${headingLevel + 1}` as "h2";
  const { visits, heat, income, costs, repairs, mark, words } = report;
  const chapters = chaptersOf(report);
  const taken = income && totalOf(income);
  const spent = costs && totalOf(costs);

  // Numbered as they come, so that none is missing where somebody may not see all.
  const withFigure: ChapterId[] = chapters.filter((id) => id === "visits" || id === "heat");
  const withTable: ChapterId[] = chapters.filter((id) => id === "money" || id === "repairs");
  const numberOf = (id: ChapterId) => {
    const figure = withFigure.indexOf(id) + 1;
    return figure > 0
      ? labels.figure(write.number(figure))
      : labels.table(write.number(withTable.indexOf(id) + 1));
  };
  const exhibit = (id: ChapterId) => ({ number: numberOf(id), labels, write, fileName });

  /** The first sentence of a chapter, out of the same figures that its chart or table shows. */
  const said: Partial<Record<ChapterId, string>> = {};
  if (visits) {
    said.visits = labels.saidVisits(
      write.number(visits.now),
      write.compared(visits, labels.compared.visits),
    );
  }
  if (heat) {
    said.heat = labels.saidHeat(
      labels.heat(write.number(heat.now)),
      write.compared(heat, labels.compared.heat),
    );
  }
  if (taken && spent) {
    const [now, before] = [taken.now - spent.now, taken.before - spent.before];
    const earlier = (before < 0 ? labels.lossBefore : labels.gainBefore)(
      write.money(Math.abs(before)),
    );
    said.money = `${labels.saidMoney(write.money(taken.now), write.money(spent.now))} ${(now < 0
      ? labels.saidLoss
      : labels.saidGain)(write.money(Math.abs(now)), earlier)}`;
  }
  const mayCost = repairs?.some(({ cost }) => cost !== undefined) ?? false;
  const repaired = mayCost ? repairs?.reduce((sum, { cost }) => sum + (cost ?? 0), 0) : undefined;
  if (repairs) {
    said.repairs =
      repairs.length === 0
        ? labels.noRepairs
        : labels.saidRepairs(
            write.number(repairs.length),
            new Intl.PluralRules(locale).select(repairs.length) === "one",
            repaired === undefined ? undefined : write.money(repaired),
          );
  }

  const chart = (id: ChartId) => (
    <WeeksChart {...exhibit(id)} chart={id} part={charts[id]} mark={mark} locale={locale} />
  );
  const contents: Record<ChapterId, ReactNode> = {
    summary: (
      <div className="mt-6 grid grid-cols-1 gap-x-6 gap-y-5 @xs/report:grid-cols-2 @2xl/report:grid-cols-4 print:break-inside-avoid print:grid-cols-4">
        {(
          [
            ["visits", labels.chapters.visits, visits, "up"],
            ["income", labels.income, taken, "up"],
            ["costs", labels.costs, spent, "down"],
            ["heat", labels.chapters.heat, heat, "down"],
          ] as const
        ).map(
          ([id, label, pair, good]) =>
            pair && (
              <Stat key={id}>
                <StatLabel>{label}</StatLabel>
                <StatValue
                  value={pair.now}
                  locale={locale}
                  {...(id === "heat" && { unit: labels.heatShort })}
                  {...((id === "income" || id === "costs") && { format: wholeMoney(currency) })}
                />
                <StatChange
                  value={changeOf(pair)}
                  good={good}
                  format={percent}
                  locale={locale}
                  from={labels.fromBefore}
                  upLabel={labels.up}
                  downLabel={labels.down}
                  noChangeLabel={labels.noChange}
                  noEarlierLabel={labels.noEarlier}
                />
              </Stat>
            ),
        )}
      </div>
    ),
    visits: chart("visits"),
    money: income && costs && <MoneyTable {...exhibit("money")} income={income} costs={costs} />,
    heat: chart("heat"),
    repairs: repairs && repairs.length > 0 && (
      <RepairsTable {...exhibit("repairs")} repairs={repairs} total={repaired} />
    ),
    outlook: (
      <ul className="mt-4 border-border border-t">
        {report.outlook?.map(({ day, what, by }) => (
          <li
            key={`${day}${what}`}
            className="grid gap-x-6 border-border border-b py-3 @xl/report:grid-cols-[9rem_minmax(0,1fr)_auto] print:break-inside-avoid print:grid-cols-[9rem_minmax(0,1fr)_auto]"
          >
            <time dateTime={day} className="text-muted-foreground" suppressHydrationWarning>
              {write.day(day)}
            </time>
            <span className="wrap-anywhere min-w-0">{what}</span>
            <span className="text-muted-foreground">{by}</span>
          </li>
        ))}
      </ul>
    ),
  };

  const paper = (
    <>
      <header className="border-border border-b pb-6">
        <Title
          ref={titleRef}
          tabIndex={-1}
          className="wrap-anywhere text-balance font-semibold text-3xl/9 tracking-tight focus-visible:outline-hidden"
        >
          {title}
        </Title>
        <p className="mt-3 text-pretty text-muted-foreground" suppressHydrationWarning>
          {labels.span(write.day(report.from), write.day(report.to))}
        </p>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 text-muted-foreground text-sm/6">
          {report.isDraft && <Status tone="warning">{labels.draft}</Status>}
          <span suppressHydrationWarning>
            {labels.version(report.version, write.day(report.made), report.by)}
          </span>
        </p>
        {report.change && (
          <p className="text-pretty text-muted-foreground text-sm/6">
            {labels.change(report.change)}
          </p>
        )}
        {report.isDraft && <p className="mt-3 text-sm/6">{labels.draftText}</p>}
        <p className="mt-1 hidden text-sm/6 print:block">
          {/* The address stands after the words, and leads there from a PDF. */}
          <Link href={href} className="wrap-anywhere after:content-['_'_attr(href)]">
            {labels.readAt}
          </Link>
        </p>
      </header>
      {chapters.map((id) => (
        <section
          key={id}
          aria-labelledby={prefix + id}
          className="mt-10 leading-7 print:mt-6 print:text-sm/6"
        >
          <Heading
            id={prefix + id}
            className="scroll-mt-20 font-semibold text-xl/7 tracking-tight print:break-after-avoid"
          >
            {labels.chapters[id]}
          </Heading>
          {[said[id], ...(words[id] ?? [])].map(
            (text) =>
              text && (
                <p
                  key={text}
                  className="mt-3 text-pretty print:[orphans:3] print:[widows:3]"
                  suppressHydrationWarning
                >
                  {text}
                </p>
              ),
          )}
          {contents[id]}
        </section>
      ))}
    </>
  );
  return report.isDraft ? (
    <Watermark text={labels.draft} size="lg" gap="lg">
      {paper}
    </Watermark>
  ) : (
    paper
  );
}
