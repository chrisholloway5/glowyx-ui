"use client";

import { cn } from "cn";
import {
  buttonVariants,
  ChoiceCardDescription,
  ChoiceCardTitle,
  DescriptionList,
  Field,
  FieldError,
  FieldLabel,
  formatDate,
  formatMoney,
  InlineMessage,
  type InstantLike,
  Link,
  MoneyProvider,
  NativeSelect,
  OrderSummary,
  OrderSummaryHeader,
  OrderSummaryRow,
  OrderSummaryRows,
  OrderSummaryTotal,
  RadioCard,
  RadioGroup,
  ReturnsPicker,
  type ReturnsPickerProduct,
  type ReturnsPickerValue,
  type SectionProps,
  type TimeZoneId,
  useDraft,
  Wizard,
  WizardActions,
  WizardProgress,
  WizardStep,
  WizardTitle,
} from "glowyx-ui";
import { type ReactNode, useEffect, useState } from "react";
import {
  deliveryBack as ourDeliveryBack,
  type labels as ourLabels,
  outcomes as ourOutcomes,
  problem as ourProblem,
  reasons as ourReasons,
  ways as ourWays,
  withdraw as ourWithdraw,
  type ReturnableOrder,
  type ReturnOutcome,
  type ReturnReason,
  type ReturnWay,
} from "./return-request-data";
import { ReturnRequestPicture } from "./return-request-picture";
import { isOver, refundFor, returnedBefore } from "./return-request-sums";

/** What somebody asks for. All of it comes from a browser: look up the prices and the days again. */
export interface ReturnRequestValues {
  /** The same for a second try after an answer was lost, so that your server registers one return and not two. */
  id: string;
  number: string;
  lines: readonly {
    lineId: string;
    quantity: number;
    reason?: string | undefined;
    note?: string | undefined;
    /** The variant that is wanted instead. Without one it is paid back. */
    exchangeFor?: string | undefined;
  }[];
  outcome: ReturnOutcome;
  way: string;
  /** What the page said that it comes to. Null for a gift, whose price isn't shown. */
  refund: string | null;
  /**
   * The ids of requests whose answer was lost, and in place of which this one was made. Should one of them have
   * been registered after all, this one takes its place.
   */
  replaces?: readonly string[] | undefined;
}

export type ReturnRequestAnswer =
  | {
      /** The number of the return. */
      number: string;
      /** The label to print, or the page with the code. */
      label?: { href: string } | undefined;
      /** What people show at the counter. */
      code?: string | undefined;
      /** The last day to hand it over. */
      sendBy?: string | undefined;
    }
  | {
      /** Why it can't be registered. Nothing was. */
      error: string;
      /** What it comes to by now, when that is why. */
      refund?: string | undefined;
    };

export interface ReturnRequestStepsProps {
  /** Registers the return. When it throws, the page says so and keeps the `id` for the next try. */
  onSend?: ((request: ReturnRequestValues) => Promise<ReturnRequestAnswer>) | undefined;
  reasons?: readonly ReturnReason[] | undefined;
  /** Whether a reason has to be given. The law of many countries lets people keep it to themselves. */
  reasonRequired?: boolean | undefined;
  outcomes?: readonly ReturnOutcome[] | undefined;
  ways?: readonly ReturnWay[] | undefined;
  problem?: typeof ourProblem | undefined;
  withdraw?: typeof ourWithdraw | undefined;
  deliveryBack?: boolean | undefined;
  /** The start of the name under which the browser keeps what was entered. `null` keeps nothing. */
  keepAs?: string | null | undefined;
}

interface Props extends ReturnRequestStepsProps {
  order: ReturnableOrder;
  /** The order's own page. */
  back: string | null;
  /** Why nothing of the order can go back. It stands here in place of the steps. */
  closed: ReactNode;
  now: InstantLike;
  timeZone: TimeZoneId;
  locale: string;
  labels: typeof ourLabels;
  headingLevel: NonNullable<SectionProps["headingLevel"]>;
}

const stepNames = ["goods", "want", "way", "check"] as const;
type StepName = (typeof stepNames)[number];
const wraps =
  "h-auto min-h-10 min-w-0 max-w-full shrink whitespace-normal wrap-anywhere py-1.5 text-center";
/** In the list of what can be had instead: none of it. */
const none = "money";

interface Entered {
  step: StepName;
  goods: ReturnsPickerValue;
  outcome: ReturnOutcome | null;
  /** What each line is exchanged for, by its id. */
  sizes: Readonly<Record<string, string>>;
  way: string | null;
  /** The request as it was sent, for as long as nobody knows whether it was registered. */
  sent: ReturnRequestValues | null;
  /** The ids of those that were changed before anybody knew. */
  lost: readonly string[];
}

const nothing: Entered = {
  step: "goods",
  goods: [],
  outcome: null,
  sizes: {},
  way: null,
  sent: null,
  lost: [],
};

/** `randomUUID` is missing on a page without https. */
const newId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

/** Four steps from the goods to the label. What was entered survives a reload and the way back. */
export function ReturnRequestSteps({
  order,
  back,
  closed,
  onSend,
  reasons = ourReasons,
  reasonRequired = false,
  outcomes: ownOutcomes = ourOutcomes,
  ways = ourWays,
  problem = ourProblem,
  withdraw = ourWithdraw,
  deliveryBack = ourDeliveryBack,
  keepAs = "return",
  now,
  timeZone,
  locale,
  labels,
  headingLevel,
}: Props) {
  const { number, lines, currency, payment, isGift = false } = order;
  const fill = (address: string) => address.replaceAll("{number}", encodeURIComponent(number));
  const [entered, setEntered] = useState(nothing);
  const [isRestored, setRestored] = useState(false);
  const [done, setDone] = useState<{ answer: ReturnRequestAnswer | null; sum: string | null }>();
  const [corrected, setCorrected] = useState<string>();
  const { sent } = entered;
  const change = (next: Partial<Entered>) => setEntered((last) => ({ ...last, ...next }));
  /** Another choice makes another request of it, and what the server said was about the one before. */
  const choose = (next: Partial<Entered>) => {
    setCorrected(undefined);
    setEntered(({ sent, lost, ...last }) => ({
      ...last,
      ...next,
      sent: null,
      lost: sent ? [...lost, sent.id] : lost,
    }));
  };

  const draft = useDraft<Entered>({
    key: keepAs === null || done ? undefined : `${keepAs}-${number}`,
    values: entered,
    store: "session",
    wait: 200,
  });
  const { found, restore } = draft;
  useEffect(() => {
    if (!found) return;
    // eslint-disable-next-line -- only an effect can read the browser's store
    setEntered({ ...nothing, ...restore() });
    setRestored(true);
  }, [found, restore]);

  const money = (amount: string) => formatMoney(amount, { currency, locale });
  const day = (date: string) =>
    formatDate(date, { locale, parts: { day: "numeric", month: "long", year: "numeric" } });
  const before = returnedBefore(order);
  const items = lines.map((line): ReturnsPickerProduct => {
    const until = line.returnBy ?? order.returnBy;
    const left = Math.max(0, line.quantity - (before.get(line.id) ?? 0));
    const blocked =
      line.notReturnable ?? (isOver(until, now, timeZone) ? labels.tooLate : undefined);
    return {
      id: line.id,
      name: line.name,
      image: <ReturnRequestPicture picture={line.picture} />,
      options: Object.entries(line.options).map(([label, value]) => ({ label, value })),
      quantity: line.quantity,
      returnable: left,
      // What has gone back already isn't a matter of days any more.
      ...(until !== undefined && !line.notReturnable && left > 0 && { until }),
      ...(blocked && { blocked }),
      ...(!isGift && { price: line.price }),
    };
  });
  const lineOf = (id: string) => lines.find((line) => line.id === id);
  // What was kept may name something that can't go back any more, or more of it than is left. But a request that
  // waits for its answer stays as it was: it may be the reason why nothing is left.
  const picks = entered.goods.flatMap((pick) => {
    const item = items.find((one) => one.id === pick.id);
    if (!item || sent) return item ? [pick] : [];
    const quantity = Math.min(pick.quantity, item.returnable ?? 0);
    return item.blocked || quantity <= 0 ? [] : [{ ...pick, quantity }];
  });
  const swaps = picks.filter(({ id }) => lineOf(id)?.exchanges?.some(({ soldOut }) => !soldOut));
  const { outcome } = entered;
  const instead = (id: string) => {
    const size = entered.sizes[id];
    if (outcome !== "exchange" || !size || size === none) return undefined;
    return lineOf(id)?.exchanges?.find((one) => one.value === size && (sent || !one.soldOut));
  };
  const isOpen = (id: string) =>
    outcome === "exchange" && !entered.sizes[id] && swaps.some((swap) => swap.id === id);
  // What is still to be exchanged for something isn't money yet.
  const paidBack = picks.filter(({ id }) => !instead(id) && !isOpen(id));
  const isFault = (reason: string | undefined) =>
    reasons.some(({ value, fault }) => fault && value === reason);
  const way = ways.find(({ value }) => value === entered.way);
  // For what is the shop's own fault nobody pays.
  const isFree = picks.length > 0 && picks.every(({ reason }) => isFault(reason));
  const sums = refundFor(order, paidBack, {
    fee: isFree ? "0" : (way?.price ?? "0"),
    deliveryBack,
  });
  const ofAll = refundFor(order, picks, { fee: "0", deliveryBack });
  const total = corrected ?? sent?.refund ?? sums.total;

  const { by, card } = labels.want;
  const paidWith = payment.last4 && !isGift ? card(payment.last4) : by[payment.kind];
  const outcomes = isGift
    ? [...ownOutcomes].sort((a, b) => Number(a === "money") - Number(b === "money"))
    : ownOutcomes;

  /** What is still missing in a step, by its name. */
  const faultOf = (step: StepName): string | null => {
    if (step === "goods") return picks.length > 0 ? null : labels.picker.missingItems;
    if (step === "want") {
      if (!outcome || !outcomes.includes(outcome)) return labels.want.missing;
      if (outcome !== "exchange") return null;
      if (swaps.length === 0) return labels.want.noExchange;
      const open = swaps.find(({ id }) => entered.sizes[id] !== none && !instead(id));
      return open ? labels.want.missingSize(lineOf(open.id)?.name ?? "") : null;
    }
    if (step === "way") return way ? null : labels.way.missing;
    return null;
  };

  const send = async () => {
    let request = sent;
    if (!request) {
      // Something may have been changed on the way back that an earlier step has to know.
      for (const step of stepNames) {
        const fault = faultOf(step);
        if (fault) return { [step]: { "": fault } };
      }
      if (!outcome || !way) return undefined;
      request = {
        id: newId(),
        number,
        outcome,
        way: way.value,
        refund: isGift ? null : total,
        lines: picks.map(({ id, quantity, reason, note }) => ({
          lineId: id,
          quantity,
          reason,
          note,
          exchangeFor: instead(id)?.value,
        })),
        ...(entered.lost.length > 0 && { replaces: entered.lost }),
      };
    }
    if (!onSend) {
      setDone({ answer: null, sum: null });
      return undefined;
    }
    // Kept before it is sent: a lost answer and a reload must not make a second return of it.
    change({ sent: request });
    const answer = await onSend(request);
    if ("error" in answer) {
      change({ sent: null });
      // The sum of a gift is the business of the one who paid, so it isn't said here.
      if (answer.refund === undefined || isGift) return answer.error || labels.summary.refused;
      setCorrected(answer.refund);
      return answer.error || labels.summary.changed(money(answer.refund));
    }
    draft.clear();
    setDone({ answer, sum: isGift || Number(total) === 0 ? null : money(total) });
    return undefined;
  };

  // Not before a lost answer is there, and not in place of the number of a return.
  if (closed && !sent && !done) return closed;

  const level = Math.min(headingLevel + 1, 6) as 2;
  const nameOf = (value: ReturnOutcome) => {
    const label = labels.want[value];
    if (isGift || value === "exchange") return label;
    return labels.want.sum(label, money(ofAll.total));
  };
  const textOf = (value: ReturnOutcome) => {
    if (value === "money") return isGift ? labels.want.moneyGift : labels.want.moneyText(paidWith);
    if (value === "credit") return isGift ? labels.want.creditGift : labels.want.creditText;
    return swaps.length > 0 ? labels.want.exchangeText : labels.want.noExchange;
  };
  const priceOf = ({ price }: ReturnWay) =>
    isFree || Number(price) === 0 ? labels.way.free : labels.way.costs(money(price));

  const summary = !isGift && picks.length > 0 && paidBack.length > 0 && (
    <OrderSummary
      variant="plain"
      size="sm"
      total={total}
      labels={{ title: labels.summary.title }}
      aria-label={labels.summary.title}
    >
      <OrderSummaryHeader headingLevel={level} />
      {/* When the server has another sum, these wouldn't come to it. */}
      {Number(total) === Number(sums.total) && (
        <OrderSummaryRows>
          <OrderSummaryRow label={labels.summary.goods} value={sums.goods} />
          {sums.delivery && (
            <OrderSummaryRow label={labels.summary.delivery} value={sums.delivery} />
          )}
          {sums.fee && (
            <OrderSummaryRow tone="discount" label={labels.summary.fee} value={sums.fee} />
          )}
        </OrderSummaryRows>
      )}
      <OrderSummaryTotal
        label={outcome === "credit" ? labels.summary.credit : labels.summary.total}
      />
      {order.amounts.discount && (
        <p className="m-0 text-muted-foreground text-sm">{labels.summary.note}</p>
      )}
    </OrderSummary>
  );

  return (
    <MoneyProvider currency={currency} locale={locale}>
      <Wizard
        // It learns its first step as it begins, so what was found begins anew.
        key={isRestored ? "restored" : "new"}
        steps={stepNames.map((value) => ({ value, title: labels.steps[value] }))}
        defaultStep={entered.step}
        defaultValues={{ goods: {}, want: {}, way: {}, check: {} }}
        onStepChange={(step) => change({ step: step as StepName })}
        onComplete={send}
        history
        labels={labels.wizard}
        // Always something: the wizard ends only where there is an end, and asks for it before the answer is drawn.
        done={done ? <Done {...{ done, way, back, labels, level, day, outcome }} /> : null}
      >
        <WizardProgress size="sm" />
        {isRestored && (
          <InlineMessage tone="info" live="polite">
            {sent ? labels.unsure : labels.restored}
          </InlineMessage>
        )}
        <WizardStep value="goods" validate={() => faultOf("goods")}>
          <WizardTitle headingLevel={level} className="mb-5" />
          <ReturnsPicker
            items={items}
            value={entered.goods.map(({ id, quantity, reason, note }) => ({
              id,
              quantity,
              reason,
              note,
            }))}
            onValueChange={(goods) => choose({ goods })}
            reasons={reasons}
            reasonRequired={reasonRequired}
            name="lines"
            required
            currency={currency}
            locale={locale}
            labels={labels.picker}
            quantityLabels={{
              increase: (item) => `${labels.stepper.increase}${item ? `, ${item}` : ""}`,
              decrease: (item) => `${labels.stepper.decrease}${item ? `, ${item}` : ""}`,
              max: labels.picker.limit,
            }}
          />
          {picks.some(({ reason }) => isFault(reason)) && (
            <InlineMessage tone="info" live="polite" className="mt-5">
              {labels.fault}{" "}
              {problem && (
                <Link href={fill(problem.href)} tone="default">
                  {problem.label}
                </Link>
              )}
            </InlineMessage>
          )}
          {(problem || withdraw) && (
            <div className="mt-2 grid grid-cols-1 gap-3">
              <Notes notes={[problem, withdraw]} fill={fill} />
            </div>
          )}
        </WizardStep>

        <WizardStep value="want" validate={() => faultOf("want")}>
          <WizardTitle headingLevel={level} className="mb-5" />
          <RadioGroup
            name="outcome"
            aria-label={labels.steps.want}
            value={outcome ?? ""}
            onValueChange={(value) => choose({ outcome: value as ReturnOutcome })}
            className="grid grid-cols-1 gap-3"
          >
            {outcomes.map((value) => (
              <RadioCard
                key={value}
                value={value}
                disabled={value === "exchange" && swaps.length === 0}
              >
                <ChoiceCardTitle>{nameOf(value)}</ChoiceCardTitle>
                <ChoiceCardDescription>{textOf(value)}</ChoiceCardDescription>
              </RadioCard>
            ))}
          </RadioGroup>
          {outcome === "exchange" && swaps.length > 0 && (
            <div className="mt-6 grid grid-cols-1 gap-5">
              {swaps.map(({ id }) => {
                const line = lineOf(id);
                return (
                  <Field key={id} name={`size-${id}`}>
                    <FieldLabel>{labels.want.size(line?.name ?? "")}</FieldLabel>
                    <NativeSelect
                      value={entered.sizes[id] ?? ""}
                      onValueChange={(size) => choose({ sizes: { ...entered.sizes, [id]: size } })}
                      className="w-full max-w-sm"
                    >
                      <option value="" disabled>
                        {labels.want.chooseSize}
                      </option>
                      {line?.exchanges?.map(({ value, label, soldOut }) => (
                        <option key={value} value={value} disabled={soldOut}>
                          {soldOut ? labels.want.soldOut(label) : label}
                        </option>
                      ))}
                      <option value={none}>{labels.want.moneyInstead}</option>
                    </NativeSelect>
                    <FieldError />
                  </Field>
                );
              })}
            </div>
          )}
        </WizardStep>

        <WizardStep value="way" validate={() => faultOf("way")}>
          <WizardTitle headingLevel={level} className="mb-5" />
          <RadioGroup
            name="way"
            aria-label={labels.way.legend}
            value={entered.way ?? ""}
            onValueChange={(value) => choose({ way: String(value) })}
            className="grid grid-cols-1 gap-3"
          >
            {ways.map((one) => (
              <RadioCard key={one.value} value={one.value}>
                <ChoiceCardTitle>{labels.way.title(one.title, priceOf(one))}</ChoiceCardTitle>
                <ChoiceCardDescription>{one.text}</ChoiceCardDescription>
              </RadioCard>
            ))}
          </RadioGroup>
        </WizardStep>

        <WizardStep value="check">
          <WizardTitle headingLevel={level} className="mb-5" />
          <DescriptionList
            layout="side"
            termWidth="8rem"
            items={[
              {
                term: labels.check.goods,
                value: (
                  <ul className="m-0 list-none p-0">
                    {picks.map(({ id, quantity, reason }) => (
                      <li key={id}>
                        {labels.check.item(lineOf(id)?.name ?? "", quantity)}
                        {reason && (
                          <span className="block text-muted-foreground text-sm">
                            {reasons.find(({ value }) => value === reason)?.label}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                ),
              },
              {
                term: labels.check.outcome,
                value: (
                  <ul className="m-0 list-none p-0">
                    {picks.map(({ id }) => {
                      const size = instead(id);
                      return (
                        size && (
                          <li key={id}>
                            {labels.check.exchanged(lineOf(id)?.name ?? "", size.label)}
                          </li>
                        )
                      );
                    })}
                    {paidBack.length > 0 && (
                      <li>{outcome === "credit" ? labels.want.credit : labels.want.money}</li>
                    )}
                  </ul>
                ),
              },
              ...(way
                ? [{ term: labels.check.way, value: labels.way.title(way.title, priceOf(way)) }]
                : []),
            ]}
          />
        </WizardStep>
        {!done && summary && (
          <div className="border-border border-t pt-5" data-slot="return-request-summary">
            {summary}
          </div>
        )}
        <WizardActions />
      </Wizard>
    </MoneyProvider>
  );
}

interface NotesProps {
  notes: readonly (typeof ourProblem)[];
  fill: (address: string) => string;
}

function Notes({ notes, fill }: NotesProps) {
  return notes.map(
    (note) =>
      note && (
        <p key={note.href} className="m-0 text-muted-foreground text-sm leading-6">
          {note.text}{" "}
          <Link href={fill(note.href)} tone="default">
            {note.label}
          </Link>
        </p>
      ),
  );
}

interface DoneProps {
  done: { answer: ReturnRequestAnswer | null; sum: string | null };
  way: ReturnWay | undefined;
  outcome: ReturnOutcome | null;
  back: string | null;
  labels: typeof ourLabels;
  level: 2;
  day: (date: string) => string;
}

/** What to do now, in the order in which people do it. */
function Done({ done: { answer, sum }, way, outcome, back, labels, level, day }: DoneProps) {
  const Heading = `h${level}` as "h2";
  const { done } = labels;
  const heading = "m-0 font-semibold text-2xl tracking-tight wrap-anywhere";
  const toOrder = back && (
    <a href={back} className={cn(buttonVariants({ variant: "outline" }), wraps)}>
      <span className="min-w-0">{labels.toOrder}</span>
    </a>
  );
  if (!answer || "error" in answer) {
    return (
      <>
        <Heading className={heading}>{done.sample}</Heading>
        <p className="m-0 mt-3 mb-5 max-w-prose text-muted-foreground">{done.sampleText}</p>
        {toOrder}
      </>
    );
  }
  let end: ReactNode = done.noSum;
  if (sum) end = outcome === "credit" ? done.credit(sum) : done.money(sum);
  return (
    <>
      <Heading className={heading}>{done.title}</Heading>
      <p className="m-0 mt-3 text-muted-foreground">
        {done.number} <bdi className="font-medium text-foreground">{answer.number}</bdi>
      </p>
      {answer.code && (
        <p className="m-0 mt-5">
          <span className="block text-muted-foreground text-sm">{done.code}</span>{" "}
          <span className="sr-only">{[...answer.code].join(" ")}</span>
          <bdi
            aria-hidden="true"
            className="block font-mono font-semibold text-2xl tracking-widest wrap-anywhere"
          >
            {answer.code}
          </bdi>
        </p>
      )}
      <ol
        aria-label={done.steps}
        className="m-0 mt-5 grid list-decimal grid-cols-1 gap-2 ps-6 leading-7 wrap-anywhere"
      >
        <li>{done.pack}</li>
        {way && <li>{done.bringBy(way.title, answer.sendBy ? day(answer.sendBy) : undefined)}</li>}
        <li>{end}</li>
      </ol>
      <div className="mt-6 flex flex-wrap gap-3">
        {answer.label && (
          <a href={answer.label.href} className={cn(buttonVariants(), wraps)}>
            <span className="min-w-0">{done.label}</span>
          </a>
        )}
        {toOrder}
      </div>
    </>
  );
}
