"use client";

import { cn } from "cn";
import {
  BillingPeriodProvider,
  BillingPeriodSwitch,
  Button,
  buttonVariants,
  type FormResult,
  formatMoney,
  InlineMessage,
  MoneyProvider,
  PlanPicker,
  type PlanPickerOption,
  PlanPickerPlan,
  QuantityStepper,
  SettingsPanel,
  SettingsPanelBody,
  SettingsPanelDescription,
  SettingsPanelFooter,
  SettingsPanelHeader,
  SettingsPanelLock,
  type SettingsPanelProps,
  SettingsPanelTitle,
  Skeleton,
  useFormSubmit,
} from "glowyx-ui";
import { CheckIcon, MinusIcon, PlusIcon } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import {
  type ComingChange,
  current as ourCurrent,
  labels as ourLabels,
  locale as ourLocale,
  people as ourPeople,
  peopleHref as ourPeopleHref,
  pickerLabels as ourPickerLabels,
  plans as ourPlans,
  priceLabels as ourPriceLabels,
  type PlanChoice,
  type PlanQuote,
} from "./settings-plans-data";
import { pretend } from "./settings-plans-sample";

interface Options {
  /** Aborted once nobody waits for the answer. */
  signal: AbortSignal;
}

export interface PlanActions {
  /** What this choice would cost. Asked again after each change of it; an older answer is dropped. */
  quote: (choice: PlanChoice, options: Options) => Promise<PlanQuote>;
  /**
   * Pays and changes, for the sum that was shown. Check that it is still right, and say so if it isn't.
   * `key` is the same when somebody tries the same change again, so that nobody pays twice. When the bank
   * asks for a confirmation, do that in here too.
   */
  change: (
    order: PlanChoice & { dueNow: string; key: string },
    options: Options,
    // biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing is a success
  ) => Promise<FormResult<never> | void>;
}

export interface SettingsPlansProps extends Omit<SettingsPanelProps, "children" | "title"> {
  title?: ReactNode;
  /** The smallest first. With a price for the year, each of them needs one. */
  plans?: readonly PlanPickerOption[];
  current?: PlanChoice;
  /** What was chosen earlier and starts on a later day. */
  coming?: ComingChange | null;
  /** How many people are there now. There can't be fewer seats. */
  people?: number;
  peopleHref?: string;
  /** The most seats that can be had without a talk. */
  maxSeats?: number;
  /** Without them the section says that it is a sample. */
  actions?: PlanActions;
  /** Closes it, with the reason and whom to ask. */
  locked?: { reason: ReactNode; action?: ReactNode } | null;
  /** The level of the title. */
  headingLevel?: 2 | 3 | 4;
  labels?: Partial<typeof ourLabels>;
  pickerLabels?: typeof ourPickerLabels;
  priceLabels?: typeof ourPriceLabels;
  locale?: string;
}

const breaks = "wrap-anywhere h-auto min-h-8 max-w-full whitespace-normal";
const isSame = (one: PlanChoice | null, other: PlanChoice | null) =>
  one?.plan === other?.plan && one?.period === other?.period && one?.seats === other?.seats;

/** A plan with one of its prices, or the picker would bring a second switch for them. */
const pricedBy = (plan: PlanPickerOption, period: PlanChoice["period"]): PlanPickerOption =>
  plan.prices?.[period] === undefined
    ? plan
    : { ...plan, price: undefined, prices: { [period]: plan.prices[period] } };

type Asked = { of: PlanChoice; quote?: PlanQuote; hasFailed?: boolean };

/** Another plan, period or number of people, with the sum before anything happens. */
export function SettingsPlans({
  title,
  plans = ourPlans,
  current: givenCurrent = ourCurrent,
  coming: givenComing = null,
  people = ourPeople,
  peopleHref = ourPeopleHref,
  maxSeats = 500,
  actions = pretend,
  locked = null,
  headingLevel = 2,
  labels: ownLabels,
  pickerLabels = ourPickerLabels,
  priceLabels = ourPriceLabels,
  locale = ourLocale,
  // Settings Shell leads here by it.
  id = "plans",
  className,
  ...props
}: SettingsPlansProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const Heading = `h${headingLevel}` as "h2";
  const Below = `h${headingLevel + 1}` as "h3";
  const isSample = actions === pretend;
  const heading = useRef<HTMLHeadingElement>(null);
  const textId = useId();

  // What was changed here counts until the page hands in something newer.
  const given = { current: givenCurrent, coming: givenComing };
  const [changed, setChanged] = useState({ of: given, is: given });
  const isOurs = isSame(changed.of.current, givenCurrent) && isSame(changed.of.coming, givenComing);
  const { current, coming } = isOurs ? changed.is : given;
  /** What goes on by itself when nobody does anything. */
  const standing = coming ?? current;
  const [choice, setChoice] = useState<PlanChoice>(standing);
  const [asked, setAsked] = useState<Asked>();
  const [tries, setTries] = useState(0);
  const [said, setSaid] = useState("");
  const isNothing = isSame(choice, standing);

  const latest = useRef(actions);
  useEffect(() => {
    latest.current = actions;
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: `tries` asks once more for the same choice
  useEffect(() => {
    if (isNothing) return;
    const request = new AbortController();
    // Somebody who presses plus five times asks once.
    const timer = setTimeout(async () => {
      try {
        const quote = await latest.current.quote(choice, { signal: request.signal });
        if (!request.signal.aborted) setAsked({ of: choice, quote });
      } catch {
        if (!request.signal.aborted) setAsked({ of: choice, hasFailed: true });
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      request.abort();
    };
  }, [choice, isNothing, tries]);

  const isReady = asked !== undefined && isSame(asked.of, choice);
  const quote = isReady ? asked.quote : undefined;
  const hasFailed = isReady && asked.hasFailed === true;

  const plan = plans.find((one) => one.id === choice.plan);
  const nameOf = (id: string) => plans.find((one) => one.id === id)?.name ?? "";
  const currency = plan?.currency ?? "USD";
  const money = (amount: string) => formatMoney(amount, { currency, locale });
  const day = (date: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(date));

  /** The same for each try of one choice, until your server has said yes or no to it. */
  const key = useRef<{ of: PlanChoice; is: string }>(undefined);
  const { submit, pending, message, reset } = useFormSubmit<PlanQuote, never>(
    async ({ dueNow }, options) => {
      if (!key.current || !isSame(key.current.of, choice)) {
        key.current = { of: choice, is: crypto.randomUUID() };
      }
      const answer = await actions.change({ ...choice, dueNow, key: key.current.is }, options);
      if (answer && !answer.ok) {
        // That try is over. The next one is a new one, and its sum may be another.
        key.current = undefined;
        setTries((count) => count + 1);
      }
      return answer;
    },
    {
      offlineMessage: labels.offline,
      onDone: (_, { startsAt }) => {
        const next =
          startsAt === "now"
            ? { current: choice, coming: null }
            : { current, coming: { ...choice, date: startsAt } };
        setChanged({ of: given, is: next });
        const done = next.coming
          ? labels.doneOn(day(next.coming.date))
          : labels.done(nameOf(choice.plan));
        setSaid(isSample ? labels.sample : done);
        heading.current?.focus();
      },
    },
  );
  const write = (change: Partial<PlanChoice>) => {
    if (pending) return;
    reset();
    setSaid("");
    setChoice((now) => ({ ...now, ...change }));
  };

  const isDue = quote !== undefined && Number(quote.dueNow) > 0;
  const isLater = quote !== undefined && quote.startsAt !== "now";
  const isOver = (quote?.over?.length ?? 0) > 0;

  return (
    <SettingsPanel
      {...props}
      id={id}
      className={cn("wrap-break-word mx-auto max-w-3xl", className)}
    >
      <SettingsPanelHeader>
        <SettingsPanelTitle render={<Heading />} ref={heading} tabIndex={-1}>
          {title ?? labels.title}
        </SettingsPanelTitle>
        <SettingsPanelDescription>
          {labels.now(nameOf(current.plan), current.seats, current.period)}{" "}
          {coming
            ? labels.coming(nameOf(coming.plan), coming.seats, coming.period, day(coming.date))
            : !locked && labels.nothingYet}
        </SettingsPanelDescription>
      </SettingsPanelHeader>
      {locked ? (
        <SettingsPanelLock {...locked} />
      ) : (
        <SettingsPanelBody>
          <InlineMessage
            size="md"
            tone={isSample ? "info" : "success"}
            live="polite"
            className="empty:hidden"
          >
            {said}
          </InlineMessage>
          <MoneyProvider locale={locale}>
            <BillingPeriodProvider
              value={choice.period}
              onValueChange={(period) => write({ period })}
              changeLabel={labels.periodShown}
            >
              <BillingPeriodSwitch
                plans={plans}
                label={labels.period}
                monthLabel={labels.monthly}
                yearLabel={labels.yearly}
                savingLabel={labels.saving}
                size="sm"
              />
            </BillingPeriodProvider>
          </MoneyProvider>
          <PlanPicker
            plans={plans.map((one) => pricedBy(one, choice.period))}
            value={choice.plan}
            onValueChange={(plan) => write({ plan })}
            period={choice.period}
            current={{ plan: current.plan, period: current.period }}
            quantity={choice.seats}
            size="sm"
            locale={locale}
            labels={pickerLabels}
            priceLabels={priceLabels}
            renderPlan={(one) => (
              <PlanPickerPlan plan={one}>
                <Differences
                  plan={one}
                  plans={plans}
                  current={current.plan}
                  isOpen={one.id === choice.plan || !one.prices}
                  labels={labels}
                />
              </PlanPickerPlan>
            )}
          />
          <div
            id="seats"
            className="wrap-anywhere flex min-w-0 scroll-mt-20 flex-col items-start gap-2 text-sm"
          >
            <p id={`${textId}-seats`} className="font-medium">
              {labels.seats}
            </p>
            <QuantityStepper
              value={choice.seats}
              onValueChange={(seats) => write({ seats })}
              min={people}
              max={maxSeats}
              editable
              locale={locale}
              aria-labelledby={`${textId}-seats`}
              aria-describedby={`${textId}-people`}
              labels={{
                increase: () => labels.moreSeats,
                decrease: () => labels.fewerSeats,
                min: labels.leastSeats,
                max: labels.mostSeats,
                changed: labels.seatsNow,
              }}
            />
            <p id={`${textId}-people`} className="text-pretty text-muted-foreground">
              {labels.seatsHint(people)}{" "}
              <a
                href={peopleHref}
                className="font-medium text-foreground underline underline-offset-4"
              >
                {labels.fewer}
              </a>
            </p>
          </div>

          <div className="flex min-w-0 flex-col gap-3 rounded-lg bg-muted p-4 text-sm">
            <Below className="font-medium">{labels.summary}</Below>
            {isNothing ? (
              <p className="text-pretty">{coming ? labels.alreadyChosen : labels.unchanged}</p>
            ) : hasFailed ? (
              <div className="flex min-w-0 flex-col items-start gap-3">
                <InlineMessage size="md" tone="error" toneLabel={labels.error} live="assertive">
                  {labels.notWorkedOut}
                </InlineMessage>
                <Button
                  variant="outline"
                  size="sm"
                  className={breaks}
                  onClick={() => {
                    setAsked(undefined);
                    setTries((count) => count + 1);
                  }}
                >
                  {labels.retry}
                </Button>
              </div>
            ) : quote ? (
              <Sum {...{ quote, money, day, labels, Below }} />
            ) : (
              <div className="flex flex-col gap-2">
                <span className="sr-only">{labels.working}</span>
                <Skeleton className="h-4 w-full bg-foreground/10" />
                <Skeleton className="h-4 w-2/3 bg-foreground/10" />
              </div>
            )}
            <p aria-live="polite" className="sr-only">
              {quote && labels.said(money(quote.dueNow))}
            </p>
          </div>
        </SettingsPanelBody>
      )}
      {!locked && quote && !isNothing && !isOver && (
        <SettingsPanelFooter
          note={
            <InlineMessage
              size="md"
              tone="error"
              toneLabel={labels.error}
              live="assertive"
              className="empty:hidden"
            >
              {message}
            </InlineMessage>
          }
        >
          <Button size="sm" loading={pending} onClick={() => submit(quote)} className={breaks}>
            {isDue
              ? labels.pay(money(quote.dueNow))
              : isLater
                ? labels.changeOn(day(quote.startsAt))
                : coming && isSame(choice, current)
                  ? labels.stay(nameOf(current.plan))
                  : labels.change}
          </Button>
        </SettingsPanelFooter>
      )}
    </SettingsPanel>
  );
}

interface DifferencesProps {
  plan: PlanPickerOption;
  /** All of them, the smallest first: what stands before yours has less. */
  plans: readonly PlanPickerOption[];
  current: string;
  /** On a phone only the chosen plan is open. */
  isOpen: boolean;
  labels: typeof ourLabels;
}

/** What the present plan has, and what another one has more or less. */
function Differences({ plan, plans, current, isOpen, labels }: DifferencesProps) {
  const at = (id: string) => plans.findIndex((one) => one.id === id);
  const isYours = plan.id === current;
  const isMore = at(plan.id) > at(current);
  const ours = isYours ? [] : (plans[at(current)]?.features ?? []);
  const shown = plan.features.filter(
    ({ text, value, included = true }) =>
      !ours.some(
        (one) => one.text === text && one.value === value && (one.included ?? true) === included,
      ),
  );
  if (shown.length === 0) return null;
  const Icon = isYours ? CheckIcon : isMore ? PlusIcon : MinusIcon;
  return (
    <div
      className={cn(
        "flex-col gap-1.5 text-sm @min-[40rem]/plan-picker:flex",
        isOpen ? "flex" : "hidden",
      )}
    >
      <p className="font-medium">{isYours ? labels.yours : isMore ? labels.more : labels.less}</p>
      <ul className="flex min-w-0 flex-col gap-1">
        {shown.map(({ text, value, included = true }) => (
          <li key={text} className="flex min-w-0 gap-2">
            <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <span className="wrap-anywhere min-w-0">
              {included ? labels.feature(text, value) : labels.without(text)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface SumProps {
  quote: PlanQuote;
  money: (amount: string) => string;
  day: (date: string) => string;
  labels: typeof ourLabels;
  Below: "h3";
}

/** What the change costs, when it starts, and what it takes away. */
function Sum({ quote, money, day, labels, Below }: SumProps) {
  const { startsAt, lines, dueNow, next, tax, losses = [], over = [] } = quote;
  const row = "flex min-w-0 flex-wrap justify-between gap-x-4 gap-y-0.5";
  return (
    <>
      <p className="text-pretty">
        {startsAt === "now" ? labels.startsNow : labels.starts(day(startsAt))}
      </p>
      <dl className="flex min-w-0 flex-col gap-2 tabular-nums">
        {lines.map(({ text, amount }) => (
          <div key={text} className={row}>
            <dt className="min-w-0">{text}</dt>
            <dd>{money(amount)}</dd>
          </div>
        ))}
        <div
          className={cn(
            row,
            "font-semibold text-base",
            lines.length > 0 && "border-border border-t pt-2",
          )}
        >
          <dt>{labels.dueNow}</dt>
          <dd>{money(dueNow)}</dd>
        </div>
        {next && (
          <div className={row}>
            <dt className="text-muted-foreground">{labels.after}</dt>
            <dd>{labels.next(money(next.amount), day(next.date))}</dd>
          </div>
        )}
      </dl>
      {tax && <p className="text-muted-foreground">{tax}</p>}
      {losses.length > 0 && (
        <div className="flex min-w-0 flex-col gap-1">
          <Below className="font-medium">{labels.losses}</Below>
          <ul className="list-disc ps-5">
            {losses.map((loss) => (
              <li key={loss}>{loss}</li>
            ))}
          </ul>
        </div>
      )}
      {over.length > 0 && (
        <div className="flex min-w-0 flex-col gap-2 rounded-md border border-border bg-card p-3">
          <Below className="font-medium">{labels.over}</Below>
          <p className="text-muted-foreground">{labels.overText}</p>
          <ul className="flex min-w-0 flex-col divide-y divide-border">
            {over.map(({ text, action, href }) => (
              <li
                key={text}
                className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5 last:pb-0"
              >
                <span className="min-w-0">{text}</span>
                <a
                  href={href}
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }), breaks)}
                >
                  {action}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
