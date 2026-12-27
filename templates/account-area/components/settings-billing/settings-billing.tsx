"use client";

import { cn } from "cn";
import {
  Badge,
  buttonVariants,
  Callout,
  CalloutActions,
  CalloutContent,
  CalloutTitle,
  formatMoney,
  InlineMessage,
  Meter,
  MeterLabel,
  MeterValue,
  PaymentMark,
  SettingsPanel,
  SettingsPanelBody,
  SettingsPanelDescription,
  SettingsPanelFooter,
  SettingsPanelHeader,
  SettingsPanelLock,
  SettingsPanelTitle,
  Skeleton,
} from "glowyx-ui";
import { DownloadIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type ReactNode,
  type Ref,
  useEffect,
  useRef,
  useState,
} from "react";
import { ActButton, type Answer, useAct, useKept } from "./settings-billing-act";
import { BillToPanel } from "./settings-billing-bill-to";
import {
  type Bill,
  type BillTo,
  bills as ourBills,
  billTo as ourBillTo,
  hrefs as ourHrefs,
  labels as ourLabels,
  locale as ourLocale,
  payment as ourPayment,
  subscription as ourSubscription,
  usage as ourUsage,
  type PaymentMethod,
  type Subscription,
  type Usage,
} from "./settings-billing-data";
import { pretend } from "./settings-billing-sample";

interface Options {
  /** Aborted once nobody waits for the answer. */
  signal: AbortSignal;
}

export interface BillingActions {
  /**
   * Opens the fields of your payment provider: its own page, or its window. The number of a card never comes
   * through this page. Hand in the new `payment` once it is there.
   */
  replaceCard: (options: Options) => Answer;
  /** What the server keeps instead, such as a tax number in its usual form, may come back as `data`. */
  saveBillTo: (billTo: BillTo, options: Options) => Answer<Partial<BillTo>>;
  /** Takes the cancellation back, and says what is charged next. */
  keepPlan: (options: Options) => Answer<Pick<Subscription, "next">>;
}

export interface SettingsBillingProps
  extends Omit<ComponentPropsWithoutRef<"div">, "children" | "title"> {
  subscription?: Subscription;
  /** `null` when there is none yet. */
  payment?: PaymentMethod | null;
  billTo?: BillTo;
  /** `null` leaves the panel out. */
  usage?: readonly Usage[] | null;
  /** The last few, the newest first. */
  bills?: readonly Bill[];
  hrefs?: typeof ourHrefs;
  /** Without them the section says that it is a sample. */
  actions?: BillingActions;
  /** For somebody who may not see how it is paid: why, and whom to ask. Only the plan's name is left. */
  locked?: { reason: ReactNode; action?: ReactNode } | null;
  loading?: boolean;
  /** The level of the titles. */
  headingLevel?: 2 | 3 | 4;
  labels?: Partial<typeof ourLabels>;
  locale?: string;
}

/** Two panels beside each other end at the same line, with their footers on it. */
const evenOut = "flex flex-col *:data-[slot=settings-panel-inner]:flex-1";
const breaks = "wrap-anywhere h-auto min-h-8 max-w-full whitespace-normal";
const small = "wrap-anywhere h-auto max-w-full whitespace-normal";
const linkButton = cn(buttonVariants({ variant: "outline", size: "sm" }), breaks);
const link = "font-medium text-foreground underline underline-offset-4";

const brands: Readonly<Record<string, string>> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
};

/** What is paid next, when and how. Each fact has one way to change it. */
export function SettingsBilling({
  subscription: given = ourSubscription,
  payment = ourPayment,
  billTo: givenBillTo = ourBillTo,
  usage = ourUsage,
  bills = ourBills,
  hrefs = ourHrefs,
  actions,
  locked = null,
  loading = false,
  headingLevel = 2,
  labels: ownLabels,
  locale = ourLocale,
  className,
  ...props
}: SettingsBillingProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const Heading = `h${headingLevel}` as "h2";
  const isSample = actions === undefined;
  const { replaceCard, saveBillTo, keepPlan } = actions ?? pretend;

  const [saved, setSaved] = useKept(givenBillTo);
  const billTo = saved ?? givenBillTo;
  const [kept, setKept] = useKept(given);
  const isKept = kept !== undefined;
  const subscription = kept ?? given;
  const keeping = useAct(keepPlan, labels, (data) =>
    setKept({ ...given, status: "active", next: data?.next ?? null }),
  );

  const { plan, status, period, seats, seatPrice, currency, next, tax, until, failed } =
    subscription;

  // Two buttons lead to the provider while a payment is missing, and only one window may open.
  const card = JSON.stringify(payment);
  const [replacing, setReplacing] = useState<{ of: string; from: string; isDone: boolean }>();
  const replaced = useAct(replaceCard, labels, () =>
    setReplacing((last) => last && { ...last, isDone: true }),
  );
  const isReplaced = !replaced.pending && replacing?.isDone;

  const planTitle = useRef<HTMLHeadingElement>(null);
  /** The notice on top goes with the button that was pressed in it, and the focus would be nowhere. */
  const isInNotice = useRef(false);
  const notice = {
    onFocus: () => {
      isInNotice.current = true;
    },
    onBlur: () => {
      isInNotice.current = false;
    },
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: the notice goes by the status
  useEffect(() => {
    const title = planTitle.current;
    if (isInNotice.current && title?.ownerDocument.activeElement === title?.ownerDocument.body) {
      title?.focus();
    }
    isInNotice.current = false;
  }, [status]);

  const money = (amount: string, of = currency) => formatMoney(amount, { currency: of, locale });
  const day = (date: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(date));

  const title = (text: ReactNode, ref?: Ref<HTMLHeadingElement>) => (
    <SettingsPanelTitle
      render={<Heading />}
      ref={ref}
      tabIndex={ref ? -1 : undefined}
      className="wrap-anywhere"
    >
      {text}
    </SettingsPanelTitle>
  );
  const root = cn(
    "wrap-break-word mx-auto flex w-full min-w-0 max-w-3xl flex-col gap-6 text-foreground",
    className,
  );

  if (loading) {
    return (
      <div {...props} aria-busy="true" className={root}>
        <p role="status" className="sr-only">
          {labels.loading}
        </p>
        {[labels.plan, labels.payment, labels.bills].map((one) => (
          <SettingsPanel key={one}>
            <SettingsPanelHeader>{title(one)}</SettingsPanelHeader>
            <SettingsPanelBody className="gap-3">
              <Skeleton className="h-8 w-40 max-w-full" />
              <Skeleton className="h-4 w-64 max-w-full" />
            </SettingsPanelBody>
          </SettingsPanel>
        ))}
      </div>
    );
  }

  const state = (
    <Badge
      variant={status === "failed" ? "warning" : status === "active" ? "success" : "secondary"}
      className={small}
    >
      {labels.statuses[status]}
    </Badge>
  );

  if (locked) {
    return (
      <div {...props} className={root}>
        <SettingsPanel id="plan">
          <SettingsPanelHeader>
            {title(labels.plan)}
            <SettingsPanelDescription>{plan}</SettingsPanelDescription>
          </SettingsPanelHeader>
          <SettingsPanelLock {...locked} />
        </SettingsPanel>
      </div>
    );
  }

  const replace = (words: string, from: "notice" | "panel") => {
    // What came of it stands where it was pressed, or in the panel once the notice has gone.
    const isHere =
      (replacing?.from === "notice" && status === "failed" ? "notice" : "panel") === from;
    return (
      <ActButton
        act={() => {
          if (replaced.pending) return;
          setReplacing({ of: card, from, isDone: false });
          replaced.act();
        }}
        pending={replaced.pending}
        message={isHere ? replaced.message : null}
        said={
          !isHere || !isReplaced
            ? ""
            : isSample
              ? labels.sample
              : replacing.of === card
                ? labels.replacedSoon
                : labels.replaced
        }
        // Paying it now is the shorter way out, where there is a page for it.
        isMain={from === "notice" && !hrefs.pay}
        {...{ isSample, labels }}
      >
        {words}
      </ActButton>
    );
  };

  return (
    <div {...props} className={root}>
      {status === "trial" && until && (
        <Callout tone="info">
          <CalloutTitle suppressHydrationWarning>{labels.trial(day(until))}</CalloutTitle>
          <CalloutContent suppressHydrationWarning>
            {labels.trialText(next ? money(next.amount) : undefined)}
          </CalloutContent>
        </Callout>
      )}
      {status === "failed" && failed && (
        <Callout {...notice} tone="warning" toneLabel={labels.warning}>
          <CalloutTitle suppressHydrationWarning>
            {labels.failed(money(failed.amount), day(failed.date))}
          </CalloutTitle>
          <CalloutContent suppressHydrationWarning>
            {labels.failedText(failed.reason, until && day(until))}
          </CalloutContent>
          <CalloutActions>
            {hrefs.pay && (
              <a href={hrefs.pay} className={cn(buttonVariants({ size: "sm" }), breaks)}>
                {labels.pay(money(failed.amount))}
              </a>
            )}
            {replace(labels.replace, "notice")}
          </CalloutActions>
        </Callout>
      )}
      {status === "ending" && until && (
        <Callout {...notice} tone="info">
          <CalloutTitle suppressHydrationWarning>{labels.ending(day(until))}</CalloutTitle>
          <CalloutContent>{labels.endingText}</CalloutContent>
          <CalloutActions>
            <ActButton {...keeping} {...{ isSample, labels }} isMain>
              {labels.keep}
            </ActButton>
          </CalloutActions>
        </Callout>
      )}

      <SettingsPanel id="plan">
        <SettingsPanelHeader>
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            {title(
              <>
                {labels.plan}: {plan}
              </>,
              planTitle,
            )}
            {state}
          </div>
        </SettingsPanelHeader>
        <SettingsPanelBody className="gap-1">
          {next ? (
            <>
              <p className="text-muted-foreground text-sm">{labels.next}</p>
              <p className="flex min-w-0 flex-wrap items-baseline gap-x-2 font-semibold tabular-nums">
                <span className="text-3xl tracking-tight" suppressHydrationWarning>
                  {money(next.amount)}
                </span>{" "}
                <span className="text-base" suppressHydrationWarning>
                  {labels.on(day(next.date))}
                </span>
              </p>
              <p className="text-muted-foreground text-sm leading-6" suppressHydrationWarning>
                {labels.madeOf(seats, money(seatPrice), period)}. {tax}
              </p>
            </>
          ) : (
            // The server hasn't said yet what is charged after a plan was kept.
            !isKept && <p className="font-semibold text-base">{labels.nothing}</p>
          )}
          <InlineMessage
            size="md"
            tone={isSample ? "info" : "success"}
            live="polite"
            className="mt-2"
          >
            {isKept && (isSample ? labels.sample : labels.isKept)}
          </InlineMessage>
        </SettingsPanelBody>
        {(hrefs.seats || hrefs.plan) && (
          <SettingsPanelFooter>
            {hrefs.seats && (
              <a href={hrefs.seats} className={linkButton}>
                {labels.changeSeats}
              </a>
            )}
            {hrefs.plan && (
              <a href={hrefs.plan} className={linkButton}>
                {labels.changePlan}
              </a>
            )}
          </SettingsPanelFooter>
        )}
      </SettingsPanel>

      <div className="@container min-w-0">
        <div className="grid min-w-0 gap-6 @2xl:grid-cols-2">
          <SettingsPanel id="card" className={evenOut}>
            <SettingsPanelHeader>{title(labels.payment)}</SettingsPanelHeader>
            <SettingsPanelBody className="flex-1 gap-4 text-sm">
              <Method {...{ payment, next, labels, locale }} />
              {payment?.kind !== "bill" && (
                <p className="mt-auto text-pretty text-muted-foreground">{labels.replaceNote}</p>
              )}
            </SettingsPanelBody>
            {payment?.kind !== "bill" && (
              <SettingsPanelFooter>
                {replace(payment ? labels.replace : labels.addCard, "panel")}
              </SettingsPanelFooter>
            )}
          </SettingsPanel>
          <BillToPanel
            billTo={billTo}
            onSave={saveBillTo}
            onSaved={setSaved}
            {...{ isSample, labels, Heading }}
          />
        </div>
      </div>

      {usage && usage.length > 0 && (
        <SettingsPanel id="usage">
          <SettingsPanelHeader>
            {title(labels.usage)}
            <SettingsPanelDescription>{labels.usageText}</SettingsPanelDescription>
          </SettingsPanelHeader>
          <SettingsPanelBody className="gap-5 text-sm">
            {usage.map(({ id, label, text, share }) =>
              share === null ? (
                <p key={id} className="flex min-w-0 flex-wrap justify-between gap-x-4 gap-y-1">
                  <span className="wrap-anywhere min-w-0 font-medium">{label}</span>
                  <span className="wrap-anywhere min-w-0 text-muted-foreground tabular-nums">
                    {text}
                  </span>
                </p>
              ) : (
                <Meter
                  key={id}
                  value={share}
                  max={1}
                  size="sm"
                  getAriaValueText={() => text}
                  className="*:data-[slot=meter-header]:flex-wrap"
                >
                  <MeterLabel>{label}</MeterLabel>
                  <MeterValue className="wrap-anywhere">{() => text}</MeterValue>
                </Meter>
              ),
            )}
          </SettingsPanelBody>
        </SettingsPanel>
      )}

      <SettingsPanel id="bills">
        <SettingsPanelHeader>{title(labels.bills)}</SettingsPanelHeader>
        <SettingsPanelBody className="gap-4 text-sm">
          {bills.length === 0 ? (
            <p className="text-muted-foreground">{labels.noBills}</p>
          ) : (
            <>
              <ul className="@container/rows flex min-w-0 flex-col divide-y divide-border">
                {bills.map((bill) => (
                  <li
                    key={bill.number}
                    className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 flex-1 basis-44 flex-col gap-0.5">
                      <span className="font-medium" suppressHydrationWarning>
                        {day(bill.date)}
                      </span>
                      <span className="text-muted-foreground">{bill.number}</span>
                    </div>
                    <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                      <Badge
                        variant={bill.status === "failed" ? "warning" : "outline"}
                        className={small}
                      >
                        {labels.billStatuses[bill.status]}
                      </Badge>
                      <span className="tabular-nums" suppressHydrationWarning>
                        {money(bill.amount, bill.currency)}
                      </span>
                    </span>
                    <a
                      href={bill.href}
                      aria-label={labels.downloadOf(bill.number, day(bill.date))}
                      suppressHydrationWarning
                      className={linkButton}
                    >
                      <DownloadIcon aria-hidden="true" className="@max-[10rem]/rows:hidden" />
                      {labels.download}
                    </a>
                  </li>
                ))}
              </ul>
              <a href={hrefs.bills} className={cn(link, "w-fit max-w-full")}>
                {labels.allBills}
              </a>
            </>
          )}
        </SettingsPanelBody>
      </SettingsPanel>

      {hrefs.cancel && (status === "active" || status === "trial" || status === "failed") && (
        <p className="px-1 text-pretty text-sm leading-6" suppressHydrationWarning>
          {/* Neither a trial nor a payment that is missing is paid until any day. */}
          {labels.cancelText(next && status === "active" ? day(next.date) : undefined)}{" "}
          <a href={hrefs.cancel} className={link}>
            {labels.cancel}
          </a>
        </p>
      )}
    </div>
  );
}

interface MethodProps {
  payment: PaymentMethod | null;
  next: Subscription["next"];
  labels: typeof ourLabels;
  locale: string;
}

function Method({ payment, next, labels, locale }: MethodProps) {
  if (!payment) return <p>{labels.noPayment}</p>;
  if (payment.kind === "bill") {
    return (
      <div className="flex min-w-0 flex-col gap-1">
        <p className="font-medium">{labels.byBill}</p>
        <p className="text-pretty text-muted-foreground">{labels.byBillText(payment.days)}</p>
      </div>
    );
  }
  const { brand, last4, expires } = payment;
  const month = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${expires}-01`));
  return (
    <>
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <span aria-hidden="true" className="shrink-0">
          <PaymentMark kind="card" size="lg" />
        </span>
        <div className="min-w-0 max-w-full flex-[1_1_9rem]">
          <p className="font-medium tabular-nums">{labels.card(brands[brand] ?? brand, last4)}</p>
          <p className="text-muted-foreground" suppressHydrationWarning>
            {labels.expires(month)}
          </p>
        </div>
      </div>
      {next && next.date.slice(0, 7) > expires && (
        <InlineMessage size="md" tone="warning" toneLabel={labels.warning}>
          {labels.tooEarly}
        </InlineMessage>
      )}
    </>
  );
}
