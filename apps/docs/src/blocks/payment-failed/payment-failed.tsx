"use client";

import { cn } from "cn";
import {
  AuthDescription,
  AuthErrand,
  AuthHeader,
  AuthNotice,
  AuthPage,
  type AuthPageProps,
  AuthPanel,
  AuthTitle,
  Button,
  buttonVariants,
  type FormResult,
  formatMoney,
  type PayAnswer,
  PayButton,
  type PayCheck,
  PaymentFieldFrame,
  PaymentMark,
  PaymentMethod,
  PaymentMethodPanel,
  PaymentMethodPicker,
  type PayStatus,
  secondsToWait,
  Timeline,
  type TimelineEntry,
  useFormSubmit,
} from "glowyx-ui";
import { CalendarClockIcon } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import {
  type Account,
  type FailedBill,
  bill as ourBill,
  labels as ourLabels,
  locale as ourLocale,
  signIn as ourSignIn,
  today as ourToday,
} from "./payment-failed-data";
import { pretend } from "./payment-failed-sample";

/** With the card that was tried, or with the one in the fields of your provider. */
export type How = "same" | "another";

/** What your server said. Nothing in return counts as a success. */
// biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing is a success
type Answer = Promise<FormResult | void>;

export interface PaymentFailedActions {
  /**
   * Pays the bill. Your server lets one payment at a time begin for it. While one is under way, from another
   * window or by a try of your own, it begins none and answers `{ status: "unclear" }`. `before` says that the
   * bill was paid already. Nothing in return counts as paid, and a promise that is rejected as no answer:
   * nobody can pay again then before `check` has said how it ended.
   */
  pay: (how: How) => Promise<PayAnswer | { status: "paid"; before: true }>;
  /**
   * Asks your server how it ended, when no answer came or the bank had to be asked. `"failed"` offers to pay
   * again, so it is only for a bill with no payment under way any more, wherever it began.
   */
  check: () => Promise<PayCheck>;
  /** Sends a new link to the address for the bills, for one that has run out. Without it there is only the sign-in. */
  sendLink?: (options: { signal: AbortSignal }) => Answer;
}

export interface PaymentFailedProps
  extends Omit<AuthPageProps, "title" | "children" | "render" | "background"> {
  /** `null` for a link that has run out: your server then says nothing of the bill. */
  bill?: FailedBill | null;
  /** What only somebody who is signed in may see. Default `null`, for the page that a mail leads to. */
  account?: Account | null;
  /** Today where the customer lives: "2026-06-18". */
  today?: string;
  /** Without them the section says that it is a sample. */
  actions?: PaymentFailedActions;
  /** The fields of your payment provider for another card. */
  cardFields?: ReactNode;
  /** `null` leaves it out. */
  signIn?: typeof ourSignIn | null;
  /** A logo above the title, for a page without a header. */
  brand?: ReactNode;
  /** The level of the title. Default `1`, for a page of its own. */
  headingLevel?: 1 | 2 | 3 | 4;
  labels?: Partial<typeof ourLabels>;
  locale?: string;
}

const breaks = "wrap-anywhere h-auto min-h-10 max-w-full whitespace-normal py-2 text-center";
const link =
  "wrap-anywhere min-w-0 font-medium text-foreground text-sm underline underline-offset-4";

/** The day as people write it, wherever the clock of the reader stands. */
const dayIn = (locale: string) => (date: string) =>
  new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(date));

/** One bill that wasn't paid: why, until when all goes on, and the shortest way to pay it. */
export function PaymentFailed({
  bill = ourBill,
  account = null,
  today = ourToday,
  actions,
  cardFields,
  signIn = ourSignIn,
  brand,
  headingLevel = 1,
  labels: ownLabels,
  locale = ourLocale,
  className,
  ...props
}: PaymentFailedProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const Heading = `h${headingLevel}` as "h1";
  const titleId = useId();
  const isSample = actions === undefined;

  /** What came of the payments here, by the bill. It counts, also while the page around still says otherwise. */
  const [runs, setRuns] = useState<Readonly<Record<string, Run>>>({});
  const run = bill ? runs[bill.number] : undefined;
  const paidHere = run?.status === "paid" ? run : undefined;
  const view = !bill ? "gone" : paidHere || bill.status === "paid" ? "paid" : "open";

  const [seen, setSeen] = useState({ number: bill?.number, status: bill?.status });
  if (seen.number !== bill?.number || seen.status !== bill?.status) {
    setSeen({ number: bill?.number, status: bill?.status });
    const isSame = seen.number === bill?.number;
    const left = seen.number === undefined ? undefined : runs[seen.number];
    if (seen.number !== undefined && left && isOpen(left) && (!isSame || bill?.status === "paid")) {
      // Its button goes, and nobody hears the answer any more. Whoever comes back has to look first.
      setRuns({ ...runs, [seen.number]: { ...left, status: "unclear", isOwn: false } });
    } else if (isSame && left?.status === "error" && bill?.status === "checking") {
      // Another payment has begun after the one that was refused here, in another window or by itself.
      setRuns(Object.fromEntries(Object.entries(runs).filter(([one]) => one !== bill.number)));
    }
  }
  // Somebody has paid and opened the page again: they mustn't pay twice while it isn't known how it ended.
  // A payment that began on this page says so itself, and the fields of the provider have to stay for it.
  const isChecking =
    !run?.isOwn &&
    (run?.status === "unclear" || (bill?.status === "checking" && run?.status !== "error"));
  const isUnsure = isChecking || run?.status === "unclear" || run?.status === "confirm";

  const title = useRef<HTMLElement>(null);
  const [isNews, setIsNews] = useState(false);
  const shown = useRef(view);
  useEffect(() => {
    if (shown.current === view) return;
    shown.current = view;
    // What had the focus has gone with the form. Whoever is elsewhere on the page stays there, and hears it.
    const { activeElement, body } = document;
    const isFree = !activeElement || activeElement === body;
    if (isFree) title.current?.focus();
    setIsNews(!isFree);
  }, [view]);

  const day = dayIn(locale);
  const sum = bill ? formatMoney(bill.amount, { currency: bill.currency, locale }) : "";
  const words = !bill
    ? labels.gone
    : view === "paid"
      ? labels.paid
      : isUnsure
        ? labels.checking(sum)
        : bill.status === "stopped"
          ? labels.stopped(sum)
          : labels.open(sum);

  return (
    <AuthPage
      words="start"
      aria-labelledby={titleId}
      {...props}
      render={<section />}
      // Inside the app it is one part of a page, and no page of its own.
      className={cn(account && "min-h-0", className)}
    >
      <p role="status" className="sr-only">
        {isNews && words}
      </p>
      {/* On a small phone the sum, the reason and the button are seen at once, in a wide font too. */}
      <AuthPanel size="md" className="max-w-md @max-[30rem]/auth-page:gap-5">
        {account && <AuthErrand>{labels.forAccount(account.name)}</AuthErrand>}
        <AuthHeader>
          {brand}
          <AuthTitle
            ref={title}
            id={titleId}
            tabIndex={-1}
            render={<Heading />}
            className="@min-[30rem]/auth-page:text-2xl"
            suppressHydrationWarning
          >
            {words}
          </AuthTitle>
          {bill && (
            <AuthDescription suppressHydrationWarning>
              {labels.about(bill.plan, bill.number, day(bill.date))}
            </AuthDescription>
          )}
          {!bill && <AuthDescription>{labels.goneText}</AuthDescription>}
        </AuthHeader>

        {!bill ? (
          <Gone
            sendLink={isSample ? pretend.sendLink : actions.sendLink}
            {...{ isSample, signIn, labels }}
          />
        ) : view === "paid" ? (
          <div className="wrap-anywhere flex min-w-0 flex-col gap-1 text-pretty text-base leading-7">
            <p suppressHydrationWarning>
              {paidHere && isSample
                ? labels.sample
                : (paidHere
                    ? paidHere.before
                      ? labels.paidBefore
                      : labels.paidNow
                    : labels.isPaid)(sum)}
            </p>
            {!(paidHere && isSample) && (
              <p>{paidHere?.hadStopped ? labels.worksAgain : labels.goesOn}</p>
            )}
            {!account && <p className="text-muted-foreground text-sm">{labels.close}</p>}
          </div>
        ) : (
          <Open
            // Another bill is another payment.
            key={bill.number}
            actions={actions ?? pretend}
            run={run}
            onRun={(next) => setRuns((all) => ({ ...all, [bill.number]: next }))}
            {...{ bill, isChecking, isUnsure, today, cardFields, labels, locale, day }}
          />
        )}

        {account && (
          <p className="flex min-w-0 flex-wrap gap-x-5 gap-y-2">
            <a href={account.billHref} className={link}>
              {labels.billOf}
            </a>
            <a href={account.home.href} className={link}>
              {account.home.label}
            </a>
          </p>
        )}
      </AuthPanel>
      {bill && view === "open" && <Course level={headingLevel + 1} {...{ bill, labels, day }} />}
    </AuthPage>
  );
}

interface Run {
  status: PayStatus;
  /** It began with a press here, and wasn't only looked after. */
  isOwn: boolean;
  /** The bill was paid already. */
  before: boolean;
  /** The plan had stopped by then. */
  hadStopped: boolean;
}

/** Whether nobody knows yet how it ended. */
const isOpen = ({ status }: Run) =>
  status === "pending" || status === "confirm" || status === "unclear";

interface OpenProps {
  bill: FailedBill;
  today: string;
  actions: PaymentFailedActions;
  cardFields: ReactNode;
  isChecking: boolean;
  /** Nobody knows how a payment has ended. Then nothing here may ask for another one. */
  isUnsure: boolean;
  run: Run | undefined;
  onRun: (run: Run) => void;
  labels: typeof ourLabels;
  locale: string;
  day: (date: string) => string;
}

function Open(props: OpenProps) {
  const { bill, isChecking, isUnsure, today, actions, cardFields, run, onRun } = props;
  const { labels, locale, day } = props;
  const { card, reason, status, until, amount, currency } = bill;
  const hasRunOut = card !== null && (reason === "expired" || card.expires < today.slice(0, 7));
  const canRepeat = card !== null && !hasRunOut;
  const [chosen, setChosen] = useState<How>(canRepeat ? "same" : "another");
  // The page may hand in the bill anew, without the card or with it run out.
  const how = canRepeat ? chosen : "another";

  const isBusy = run !== undefined && isOpen(run);
  /** What the press has set off, for the news that come after it. */
  const press = useRef({ isOwn: false, before: false });

  const name = card ? labels.card(card.brand, card.last4) : undefined;
  const month = (date: string) =>
    new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(
      new Date(`${date}-01`),
    );

  return (
    <>
      <div className="wrap-anywhere flex min-w-0 flex-col gap-3 text-pretty text-sm leading-6">
        {!isUnsure && <p>{labels.reasons[hasRunOut ? "expired" : reason](name)}</p>}
        {status === "stopped" ? (
          <p suppressHydrationWarning>{labels.ended(day(until))}</p>
        ) : (
          today <= until && (
            <p className="flex min-w-0 gap-2 font-medium" suppressHydrationWarning>
              <CalendarClockIcon aria-hidden="true" className="h-lh w-4 shrink-0" />
              <span className="min-w-0" suppressHydrationWarning>
                {(today === until ? labels.lastDay : labels.until)(day(until))}
              </span>
            </p>
          )
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        {!isChecking && (
          <PaymentMethodPicker
            variant="rows"
            value={how}
            onValueChange={(value) => setChosen(value as How)}
            disabled={isBusy}
            labels={{ name: labels.how, expired: labels.expired }}
          >
            {card && (
              <PaymentMethod
                value="same"
                title={name ?? ""}
                detail={hasRunOut ? undefined : labels.expires(month(card.expires))}
                mark={<PaymentMark kind="card" />}
                status={hasRunOut ? "expired" : "ok"}
                message={hasRunOut ? labels.hasExpired(month(card.expires)) : undefined}
                disabled={hasRunOut}
              />
            )}
            <PaymentMethod
              value="another"
              title={labels.another}
              mark={<PaymentMark kind="card" />}
            >
              <PaymentMethodPanel>
                <div className="flex min-w-0 flex-col gap-3">
                  {cardFields ?? (
                    <PaymentFieldFrame label={labels.cardNumber}>
                      <span className="wrap-anywhere text-muted-foreground">{labels.noFields}</span>
                    </PaymentFieldFrame>
                  )}
                  <p className="wrap-anywhere text-pretty text-muted-foreground text-xs leading-5">
                    {labels.anotherNote}
                  </p>
                </div>
              </PaymentMethodPanel>
            </PaymentMethod>
          </PaymentMethodPicker>
        )}
        <PayButton
          type="button"
          amount={amount}
          currency={currency}
          locale={locale}
          status={isChecking ? "unclear" : undefined}
          onPay={async () => {
            press.current = { isOwn: true, before: false };
            const answer = await actions.pay(how);
            press.current.before = Boolean(answer && "before" in answer);
            return answer;
          }}
          onCheck={() => {
            if (isChecking) press.current = { isOwn: false, before: false };
            return actions.check();
          }}
          onStatusChange={(next, { error }) => {
            if (error !== undefined) console.error(error);
            // While a payment is looked after, the bill doesn't say that its plan has stopped.
            const hadStopped = status === "stopped" || (status === "checking" && today > until);
            onRun({ ...press.current, status: next, hadStopped });
          }}
          labels={labels.pay}
        />
      </div>
    </>
  );
}

interface CourseProps {
  bill: FailedBill;
  level: number;
  labels: typeof ourLabels;
  day: (date: string) => string;
}

/** When it was tried, when it is tried again, and when the plan stops. */
function Course({ bill, level, labels, day }: CourseProps) {
  const { tries, nextTry, until, status } = bill;
  const Heading = `h${level}` as "h2";
  const id = useId();
  const steps: (TimelineEntry & { date: string })[] = tries.map((date, index) => ({
    id: date,
    date,
    title: labels.tried(index + 1),
    description: labels.refused,
    state: "error",
  }));
  if (status !== "stopped") {
    if (nextTry) {
      steps.push({
        id: `next-${nextTry}`,
        date: nextTry,
        title: labels.nextTry,
        description: labels.nextTryText,
        state: "upcoming",
      });
    }
    steps.push({
      id: "until",
      date: until,
      title: labels.end,
      description: labels.endText,
      state: "upcoming",
    });
  }
  return (
    <div className="flex w-full min-w-0 max-w-md flex-col gap-4 px-1">
      <Heading id={id} className="wrap-anywhere font-semibold text-sm">
        {labels.course}
      </Heading>
      <Timeline
        aria-labelledby={id}
        size="sm"
        labels={labels.steps}
        items={steps
          .sort((one, other) => one.date.localeCompare(other.date))
          .map(({ date, ...step }) => ({
            ...step,
            dateTime: date,
            time: <span suppressHydrationWarning>{day(date)}</span>,
          }))}
      />
    </div>
  );
}

interface GoneProps {
  sendLink: PaymentFailedActions["sendLink"];
  isSample: boolean;
  signIn: typeof ourSignIn | null;
  labels: typeof ourLabels;
}

function Gone({ sendLink, isSample, signIn, labels }: GoneProps) {
  const form = useFormSubmit<null, unknown>(
    async (_, options) => {
      const answer = await sendLink?.(options);
      if (!answer || answer.ok || answer.canceled) return answer;
      const { message, errors, retryAfter } = answer;
      const isTooOften = secondsToWait(retryAfter) !== undefined;
      const why = message || Object.values(errors ?? {})[0] || (isTooOften && labels.wait);
      return { ok: false, message: why || labels.offline };
    },
    { offlineMessage: labels.offline },
  );
  return (
    <div className="flex min-w-0 flex-col gap-3">
      {signIn && (
        <a href={signIn.href} className={cn(buttonVariants(), breaks, "w-full")}>
          {signIn.label}
        </a>
      )}
      {sendLink && (
        <Button
          variant="outline"
          loading={form.pending}
          onClick={() => form.submit(null)}
          className={cn(breaks, "w-full")}
        >
          {labels.sendLink}
        </Button>
      )}
      <AuthNotice
        tone={form.message ? "error" : "info"}
        toneLabel={form.message ? labels.error : undefined}
      >
        {form.message ?? (form.done && (isSample ? labels.linkSample : labels.linkSent))}
      </AuthNotice>
    </div>
  );
}
