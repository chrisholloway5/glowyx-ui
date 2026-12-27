"use client";

import { cn } from "cn";
import {
  AddressDisplay,
  addressField,
  Button,
  buttonVariants,
  CartLine,
  CartLineImage,
  CartLineOption,
  CartLineOptions,
  CartLinePrice,
  CartLineTitle,
  Checkout,
  CheckoutAddress,
  CheckoutAside,
  CheckoutContact,
  CheckoutDelivery,
  CheckoutFrame,
  type CheckoutFrameProps,
  CheckoutHeader,
  CheckoutMain,
  CheckoutPayment,
  CheckoutPlaceOrder,
  CheckoutSection,
  CheckoutSectionContent,
  CheckoutSectionContinue,
  CheckoutSectionSummary,
  CheckoutSectionTitle,
  type CheckoutValues,
  type CountryCode,
  clearDraft,
  DescriptionList,
  Form,
  InlineMessage,
  type InstantLike,
  Link,
  MoneyProvider,
  multiplyMoney,
  OrderSummary,
  OrderSummaryHeader,
  OrderSummaryLines,
  OrderSummaryRow,
  OrderSummaryRows,
  OrderSummaryTotal,
  type PayAnswer,
  Skeleton,
  taxIn,
  useAddressState,
  useCheckoutDraft,
  useStableCallback,
} from "glowyx-ui";
import { type ReactNode, useCallback, useEffect, useId, useState } from "react";
import {
  addressIn,
  answerOf,
  basisOf,
  type CheckoutAmounts,
  type CheckoutKnownAddress,
  type CheckoutSettled,
  type CheckoutStep,
  choiceIn,
  counted,
  daysOf,
  hasMoved,
  settledBy,
  steps,
  sumsOf,
  valuesToSend,
  waysTo,
} from "./checkout-steps-answers";
import {
  type CheckoutExtra,
  type CheckoutMethod,
  type CheckoutWaysTo,
  countries as ourCountries,
  currency as ourCurrency,
  extras as ourExtras,
  first as ourFirst,
  help as ourHelp,
  items as ourItems,
  keepAs as ourKeepAs,
  known as ourKnown,
  labels as ourLabels,
  locale as ourLocale,
  methods as ourMethods,
  now as ourNow,
  shop as ourShop,
  taxRate as ourTaxRate,
  timeZone as ourTimeZone,
  ways as ourWays,
  text,
} from "./checkout-steps-data";
import { useOpenOrder } from "./checkout-steps-open";

type Labels = typeof ourLabels;

/** What is ordered. There is nothing of a card or an account in it. */
export interface CheckoutStepsOrder {
  /**
   * A second try after a lost answer has the same, also when the page was loaded again. If your server has an
   * order with it, that is this one: answer with its number, and place no other.
   */
  id: string;
  /** The sum on the button. When yours is another, charge nothing and answer with an `error` and `amounts`. */
  amount: string;
  /**
   * What was entered, by the names of the fields: `email`, `"delivery.city"`, `way`, `shipping` or `pickup`.
   * The address is always in it, also a known one, and nothing that was left again for something else.
   */
  values: CheckoutValues;
  /** The `value` of the way to pay. */
  method: string;
}

/** Your server says no. Nothing is ordered, and the page stays as it is. */
export interface CheckoutStepsRefusal {
  /** The reason, in words for the buyer. */
  error: string;
  /** Set it only when you know it: the line then says so. */
  notCharged?: boolean | undefined;
  /** The step to look at again, such as `"delivery"`. Default `"payment"`. */
  step?: CheckoutStep | undefined;
  /** What it comes to now, when that is another sum than the one on the button. */
  amounts?: CheckoutAmounts | undefined;
}

/** `number` is that of the order, and shown. `"confirm"` and `"unclear"` leave open how it ended. */
export type CheckoutStepsAnswer =
  Exclude<PayAnswer, { error: string }> | CheckoutStepsRefusal | { number: string };

export interface CheckoutStepsProps
  extends Omit<
    CheckoutFrameProps,
    "title" | "children" | "total" | "busy" | "summary" | "defaultValues" | "draft"
  > {
  title?: string | undefined;
  headingLevel?: 1 | 2 | 3 | 4 | undefined;
  /** The name of the shop leads back to the cart. */
  shop?: typeof ourShop | undefined;
  help?: typeof ourHelp | undefined;
  /** What the buyer agrees to, above the last button. */
  terms?: ReactNode | undefined;
  /** The lines of the cart. What is `unavailable` by now is shown and not counted. */
  items?: typeof ourItems | undefined;
  /** What the cart takes off or adds: a discount with a minus, wrapping. */
  extras?: readonly CheckoutExtra[] | undefined;
  /** In per cent, when one rate is in all prices. */
  taxRate?: number | null | undefined;
  countries?: readonly string[] | undefined;
  /** The countries on top of the list. */
  first?: readonly string[] | undefined;
  ways?: readonly CheckoutWaysTo[] | undefined;
  methods?: readonly CheckoutMethod[] | undefined;
  /** The fields of your payment provider, below the way to pay that has some. */
  payment?: ReactNode | undefined;
  /** What you know already. Who is known starts at the first thing missing. */
  known?: CheckoutValues | undefined;
  /** Addresses that the buyer has used before. */
  saved?: readonly CheckoutKnownAddress[] | undefined;
  /**
   * The name under which the browser keeps what is typed, until the tab is closed. Each `known.email` has its
   * own. `null` keeps nothing, and then a page that is loaded again knows of no order without an answer.
   */
  keepAs?: string | null | undefined;
  /**
   * Checks a step on your server. With an `error` it stays open and says why. `amounts` are what your server
   * has worked out: the page shows them in place of its own until something else is chosen.
   */
  onStep?:
    | ((
        step: CheckoutStep,
        values: CheckoutValues,
      ) => Promise<
        { error?: string | undefined; amounts?: CheckoutAmounts | undefined } | undefined
      >)
    | undefined;
  /**
   * Places the order. Look at everything again there: prices, stock and the address come from the browser.
   * Without it nothing is ordered, and the page says so at its end.
   */
  onPlaceOrder?: ((order: CheckoutStepsOrder) => Promise<CheckoutStepsAnswer>) | undefined;
  /**
   * Asks how the order with this id ended, when its answer was lost or the bank has still to say yes. It is
   * also asked when the page is loaded again before the answer came.
   */
  onCheckOrder?: ((id: string) => Promise<CheckoutStepsAnswer>) | undefined;
  now?: InstantLike | undefined;
  timeZone?: string | undefined;
  currency?: string | undefined;
  locale?: string | undefined;
  labels?: { [Name in keyof Labels]?: Labels[Name] } | undefined;
}

/** What a sample order does: it takes a moment, as a request would. */
const moment = () => new Promise<undefined>((resolve) => setTimeout(resolve, 900));

const firstOpen = (settled: CheckoutSettled) =>
  steps.find((step) => settled[step] === undefined) ?? "check";

/** For a button whose words may take a second line. */
const mayWrap = "h-auto max-w-full shrink whitespace-normal py-1.5 text-center wrap-anywhere";

const nobody: readonly CheckoutKnownAddress[] = [];
const field = { step: addressField.choice(steps, null) };

/** Takes the focus once it is there, since the button that had it is gone. */
const takesFocus = (element: HTMLElement | null) => element?.focus();

/**
 * A checkout that asks one thing at a time. What is answered folds into a line that stays readable, each
 * step has an entry in the browser's history, and nothing that was typed is lost on the way.
 */
export function CheckoutSteps({
  title = text.title,
  headingLevel = 1,
  shop = ourShop,
  help = ourHelp,
  terms = text.terms,
  items = ourItems,
  extras = ourExtras,
  taxRate = ourTaxRate,
  countries = ourCountries,
  first = ourFirst,
  ways = ourWays,
  methods = ourMethods,
  payment,
  known = ourKnown,
  saved = nobody,
  keepAs = ourKeepAs,
  onStep,
  onPlaceOrder,
  onCheckOrder,
  now = ourNow,
  timeZone = ourTimeZone,
  currency = ourCurrency,
  locale = ourLocale,
  labels: ownLabels,
  ...props
}: CheckoutStepsProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const titleId = useId();
  const level = Math.min(headingLevel + 1, 6) as 2;
  const Heading = `h${level}` as const;

  // Who is known has a draft of their own: the next buyer at this computer mustn't find an address.
  const key = keepAs ? [keepAs, known.email].filter(Boolean).join("-") : undefined;
  const draft = useCheckoutDraft(key);
  const values: CheckoutValues = { ...known, ...draft.values };
  const [picked, setPicked] = useState<string | null>(null);
  const method = methods.some(({ value }) => value === picked) ? picked : null;
  const address = addressIn(values, saved);
  const way = waysTo(ways, address.country);
  const choice = choiceIn(values, way);
  const facts = { values, address, choice, method };

  // What each step was answered with. Whether it still holds is seen from what stands there now.
  const [settled, setSettled] = useState<CheckoutSettled>(() => settledBy(facts, countries));
  const [settledFor, setSettledFor] = useState(address.country);
  /** Where the page begins, while its address names no step: at the first thing that is missing. */
  const [start, setStart] = useState(() => firstOpen(settledBy(facts, countries)));
  const [turn, setTurn] = useState(draft.turn);
  if (turn !== draft.turn) {
    // The browser has put back what was typed before a reload, or it was emptied.
    const known = settledBy(facts, countries);
    setTurn(draft.turn);
    setSettled(known);
    setStart(firstOpen(known));
    setSettledFor(address.country);
  }
  const wasAnswered = (step: CheckoutStep) => settled[step] !== undefined;
  const holds = (step: CheckoutStep) =>
    wasAnswered(step) && settled[step] === answerOf(step, facts);
  const missing = steps.find((step) => !holds(step)) ?? "check";

  const [{ step: asked }, setAddress] = useAddressState(field, { history: "push" });
  // An address leads no further than the answers do. The last step wants all of them as they are now.
  const canOpen = (step: CheckoutStep) =>
    step === "check"
      ? missing === "check"
      : steps.slice(0, steps.indexOf(step)).every((before) => wasAnswered(before));
  const wanted = asked ?? start;
  const step = canOpen(wanted) ? wanted : missing;
  const go = (next: string | null) => {
    if (!next || next === step) return;
    // So that Back finds this step, also when the page began without one in its address.
    setAddress({ step }, { history: "replace" });
    setAddress({ step: next as CheckoutStep });
  };

  // The sums of your server hold for what was chosen when it worked them out.
  const [given, setGiven] = useState<{ basis: string; amounts: CheckoutAmounts }>();
  const basis = basisOf(items, facts, currency);
  const isStale = given !== undefined && given.basis !== basis;
  const sums =
    given && !isStale
      ? given.amounts
      : {
          ...sumsOf(items, choice, currency, extras),
          tax: undefined,
        };
  const take = (amounts: CheckoutAmounts | undefined) => amounts && setGiven({ basis, amounts });
  const countryName = address.country
    ? (new Intl.DisplayNames(locale, { type: "region" }).of(address.country) ?? "")
    : "";

  const [problem, setProblem] = useState<{ step: CheckoutStep; text: string }>();
  const [refused, setRefused] = useState<CheckoutStep>();
  const goOn = (step: CheckoutStep) => async () => {
    setProblem(undefined);
    const say = (text: string) => {
      setProblem({ step, text });
      return false;
    };
    if (step === "contact" && !countries.includes(address.country)) {
      return say(labels.notThere(countryName));
    }
    try {
      const answer = await onStep?.(step, valuesToSend(values, saved, choice));
      take(answer?.amounts);
      if (answer?.error) return say(answer.error);
    } catch (error) {
      console.error(error);
      return say(labels.failed);
    }
    const answer = answerOf(step, facts);
    // The form asks for each choice, once that is fetched.
    if (answer === undefined) return say(labels.notYet);
    setSettled((last) => ({ ...last, [step]: answer }));
    if (step === "delivery") setSettledFor(address.country);
    if (step === refused) setRefused(undefined);
    return true;
  };

  const { choices, isLost, retry } = useChoices();
  const coming = <Coming {...{ isLost, labels }} onRetry={retry} />;

  const order = useOpenOrder(key);
  /** What was ordered. It stays on the page, also when the cart is emptied by it. */
  const shown = { email: typeof values.email === "string" ? values.email : "", items, sums };
  const [placed, setPlaced] = useState<typeof shown & { number?: string | undefined }>();
  const conclude = useStableCallback(
    (answer: CheckoutStepsAnswer, sent: typeof shown = shown): PayAnswer => {
      if (answer && "status" in answer && answer.status !== "paid") return answer;
      order.end();
      if (answer && "error" in answer) {
        setRefused(answer.step ?? "payment");
        take(answer.amounts);
        return answer;
      }
      setPlaced({ ...sent, number: answer && "number" in answer ? answer.number : undefined });
      draft.clear();
      // Also when the page was left before the answer came.
      if (key) clearDraft(key);
      return { status: "paid" };
    },
  );
  const place = async (fresh: string) => {
    setRefused(undefined);
    setEnded(undefined);
    if (!onPlaceOrder) return conclude(await moment(), shown);
    const answer = await onPlaceOrder({
      id: order.begin(fresh),
      amount: sums.total,
      values: valuesToSend(values, saved, choice),
      method: method ?? "",
    });
    return conclude(answer, shown);
  };
  /** What the button and the page make of the answer to the question how it ended. */
  const check = async (id: string) => {
    const answer = conclude(await onCheckOrder?.(id));
    if (answer && "error" in answer) return "failed";
    return answer?.status === "paid" ? "paid" : "unclear";
  };

  // The page was loaded again, or somebody comes back from the bank's: the server may know by now.
  const [isAsking, setAsking] = useState(false);
  /** What the server said when that order wasn't placed. */
  const [ended, setEnded] = useState<string>();
  const ask = useStableCallback(async () => {
    if (!onCheckOrder || !order.found) return;
    setAsking(true);
    try {
      const answer = conclude(await onCheckOrder(order.found));
      if (answer && "error" in answer) {
        setEnded(answer.error);
        // Nothing on this page is at fault: it is a new one.
        setRefused(undefined);
      }
    } catch (error) {
      console.error(error);
    }
    setAsking(false);
  });
  useEffect(() => {
    if (order.found) void ask();
  }, [order.found, ask]);

  const stateOf = (one: CheckoutStep) => {
    if (one === step) return undefined;
    if (one === refused) return "error" as const;
    return wasAnswered(one) && !holds(one) ? ("error" as const) : undefined;
  };
  const next = (one: CheckoutStep) => (
    <>
      <InlineMessage tone="error" live="assertive" className="mt-4">
        {problem?.step === one ? problem.text : null}
      </InlineMessage>
      <CheckoutSectionContinue onContinue={goOn(one)}>{labels.next}</CheckoutSectionContinue>
    </>
  );
  const isEmpty = !placed && counted(items).length === 0;
  const summary = {
    items: placed?.items ?? items,
    sums: placed?.sums ?? sums,
    isStale: isStale && !placed,
    ...{ taxRate, currency, labels },
  };
  const hasSummary = counted(summary.items).length > 0;
  let news: string | null = null;
  if (wasAnswered("delivery")) {
    if (settledFor !== address.country) news = labels.reopened(countryName);
    else if (hasMoved(settled, facts)) news = labels.moved;
  }
  const paidBy = methods.find(({ value }) => value === method)?.title;
  const arrival = choice.option && daysOf(choice.option, locale);

  return (
    <MoneyProvider currency={currency} locale={locale}>
      <CheckoutFrame
        render={<section />}
        aria-labelledby={titleId}
        defaultValues={known}
        draft={draft}
        {...props}
      >
        <CheckoutHeader
          shop={shop.name}
          href={shop.href}
          title={<span id={titleId}>{title}</span>}
          headingLevel={headingLevel}
        >
          {help && <Link href={help.href}>{help.label}</Link>}
        </CheckoutHeader>
        {hasSummary && (
          <div className="min-w-0 border-border border-b bg-muted px-4 py-3 @2xl/checkout:px-8 @5xl/checkout:hidden">
            <Summary {...summary} name={labels.bar} level={level} isFolded />
          </div>
        )}
        <CheckoutMain restoredLabel={labels.restored} clearLabel={labels.clear}>
          {(order.found || ended) && !placed && (
            <div className="mb-6 flex flex-col items-start gap-2 rounded-lg bg-muted px-4 py-2.5">
              <InlineMessage tone="warning" live="assertive" className="text-foreground">
                {order.found ? (isAsking ? labels.asking : labels.open) : ended}
              </InlineMessage>
              {order.found && onCheckOrder && !isAsking && (
                <Button variant="outline" size="sm" className={mayWrap} onClick={() => ask()}>
                  {labels.place.check}
                </Button>
              )}
            </div>
          )}
          {placed ? (
            <div className="flex flex-col gap-2">
              <Heading
                ref={takesFocus}
                tabIndex={-1}
                className="m-0 font-semibold text-2xl/8 outline-none wrap-anywhere"
              >
                {onPlaceOrder ? labels.placed : labels.sample}
              </Heading>
              <p className="m-0 text-muted-foreground wrap-anywhere">
                {onPlaceOrder ? (
                  <>
                    {placed.number && `${labels.number(placed.number)} `}
                    {placed.email && labels.receipt(placed.email)}
                  </>
                ) : (
                  labels.sampleNote
                )}
              </p>
            </div>
          ) : isEmpty ? (
            <div className="flex flex-col items-start gap-2">
              <Heading className="m-0 font-semibold text-2xl/8 wrap-anywhere">
                {labels.nothing}
              </Heading>
              <p className="m-0 text-muted-foreground wrap-anywhere">{labels.nothingNote}</p>
              <a href={shop.href} className={cn(buttonVariants({ size: "lg" }), mayWrap, "mt-4")}>
                <span className="min-w-0">{labels.toCart}</span>
              </a>
            </div>
          ) : (
            <Checkout
              value={step}
              onValueChange={go}
              completed={steps.filter(holds)}
              labels={labels.steps}
            >
              <CheckoutSection value="contact" status={stateOf("contact")}>
                <CheckoutSectionTitle headingLevel={level}>{labels.contact}</CheckoutSectionTitle>
                <CheckoutSectionSummary changeLabel={labels.change}>
                  <p className="m-0">{values.email}</p>
                  <AddressDisplay address={address} from={countries[0]} locale={locale} size="sm" />
                </CheckoutSectionSummary>
                <CheckoutSectionContent>
                  <Form aria-label={labels.contact}>
                    <CheckoutContact title={null} phone="optional" labels={labels.fields} />
                    <CheckoutAddress
                      title={null}
                      saved={saved}
                      countries={countries as readonly CountryCode[]}
                      first={first as readonly CountryCode[]}
                      locale={locale}
                      labels={labels.address}
                      fieldLabels={labels.addressFields}
                    />
                    {next("contact")}
                  </Form>
                </CheckoutSectionContent>
              </CheckoutSection>
              <CheckoutSection value="delivery" status={stateOf("delivery")}>
                <CheckoutSectionTitle headingLevel={level}>{labels.delivery}</CheckoutSectionTitle>
                <CheckoutSectionSummary changeLabel={labels.change}>
                  {choice.place ? (
                    choice.place.name
                  ) : (
                    <>
                      {choice.option?.title}
                      {arrival && <span className="block">{arrival}</span>}
                    </>
                  )}
                </CheckoutSectionSummary>
                <CheckoutSectionContent>
                  <Form aria-label={labels.delivery}>
                    <InlineMessage tone="info" live="polite" size="md" className="mb-4">
                      {news}
                    </InlineMessage>
                    <CheckoutDelivery
                      title={null}
                      options={way.options}
                      pickup={
                        way.places &&
                        way.places.length > 0 &&
                        (choices ? (
                          <choices.CheckoutPlaces
                            name="pickup"
                            required
                            places={way.places}
                            value={typeof values.pickup === "string" ? values.pickup : null}
                            onValueChange={(id) => draft.keep({ pickup: id ?? undefined })}
                            {...{ now, timeZone, locale, labels: labels.places }}
                          />
                        ) : (
                          coming
                        ))
                      }
                      {...{ now, timeZone, locale, currency }}
                      labels={labels.ways}
                      optionLabels={labels.options}
                    />
                    {next("delivery")}
                  </Form>
                </CheckoutSectionContent>
              </CheckoutSection>
              <CheckoutSection value="payment" status={stateOf("payment")}>
                <CheckoutSectionTitle headingLevel={level}>{labels.payment}</CheckoutSectionTitle>
                <CheckoutSectionSummary changeLabel={labels.change}>
                  {paidBy}
                </CheckoutSectionSummary>
                <CheckoutSectionContent>
                  <Form aria-label={labels.payment}>
                    <CheckoutPayment title={null}>
                      {choices ? (
                        <choices.CheckoutMethods
                          value={method}
                          onValueChange={setPicked}
                          {...{ methods, payment, currency, locale, labels }}
                        />
                      ) : (
                        coming
                      )}
                    </CheckoutPayment>
                    {next("payment")}
                  </Form>
                </CheckoutSectionContent>
              </CheckoutSection>
              <CheckoutSection value="check">
                <CheckoutSectionTitle headingLevel={level}>{labels.check}</CheckoutSectionTitle>
                <CheckoutSectionContent>
                  <Form aria-label={labels.check}>
                    <DescriptionList
                      layout="side"
                      termWidth="8rem"
                      items={[
                        choice.place
                          ? { term: labels.collectAt, value: choice.place.name }
                          : {
                              term: labels.goesTo,
                              value: <AddressDisplay address={address} locale={locale} />,
                            },
                        ...(arrival ? [{ term: labels.arrives, value: arrival }] : []),
                        ...(paidBy ? [{ term: labels.paidBy, value: paidBy }] : []),
                      ]}
                    />
                    <CheckoutPlaceOrder
                      amount={sums.total}
                      terms={terms}
                      labels={labels.place}
                      onPlaceOrder={({ id }) => place(id)}
                      onCheck={onCheckOrder && (() => check(order.now() ?? ""))}
                    />
                  </Form>
                </CheckoutSectionContent>
              </CheckoutSection>
            </Checkout>
          )}
        </CheckoutMain>
        <CheckoutAside className="@max-5xl/checkout:hidden">
          {hasSummary && <Summary {...summary} name={labels.summary.title} level={level} />}
        </CheckoutAside>
      </CheckoutFrame>
    </MoneyProvider>
  );
}

type Choices = typeof import("./checkout-steps-choices");

/** The choices of the later steps, which come once the page stands, so that the first step is there sooner. */
function useChoices() {
  const [choices, setChoices] = useState<Choices>();
  const [isLost, setLost] = useState(false);
  const load = useCallback(() => {
    // Without a network, say. What was typed stays, and people can try again.
    import("./checkout-steps-choices").then(setChoices, () => setLost(true));
  }, []);
  useEffect(load, [load]);
  const retry = () => {
    setLost(false);
    load();
  };
  return { choices, isLost, retry };
}

interface ComingProps {
  isLost: boolean;
  onRetry: () => void;
  labels: Labels;
}

/** Stands where a choice will be until it is fetched. */
function Coming({ isLost, onRetry, labels }: ComingProps) {
  return (
    <div className="flex flex-col items-start gap-3">
      <InlineMessage tone="error" live="assertive">
        {isLost ? labels.choiceLost : null}
      </InlineMessage>
      {isLost ? (
        <Button variant="outline" className={mayWrap} onClick={onRetry}>
          {labels.again}
        </Button>
      ) : (
        <>
          <Skeleton className="h-14 w-full rounded-lg" />
          <Skeleton className="h-14 w-full rounded-lg" />
        </>
      )}
    </div>
  );
}

interface SummaryProps {
  items: typeof ourItems;
  sums: CheckoutAmounts;
  /** Something was changed that the last sums of the server don't know. */
  isStale: boolean;
  taxRate: number | null;
  currency: string;
  labels: Labels;
  name: string;
  level: 2;
  /** One line with the total, which unfolds. */
  isFolded?: boolean;
}

/** What is bought, and what it comes to as far as that is known. */
function Summary({
  items,
  sums,
  isStale,
  taxRate,
  currency,
  labels,
  name,
  level,
  isFolded,
}: SummaryProps) {
  // Pieces, not lines. What is weighed counts as one.
  const count = counted(items).reduce(
    (sum, { quantity, unit }) => sum + (unit === undefined ? quantity : 1),
    0,
  );
  const tax =
    sums.tax === undefined && taxRate !== null
      ? taxIn(sums.total, taxRate, currency)
      : (sums.tax ?? null);
  const { total, estimatedTotal, totalSoFar } = labels.summary;
  const totalLabel = sums.delivery === null ? estimatedTotal : isStale ? totalSoFar : total;
  return (
    <OrderSummary
      variant="plain"
      collapsible={isFolded ? "always" : "never"}
      total={sums.total}
      aria-label={name}
      labels={{ ...labels.summary, title: name }}
      className="mx-auto max-w-[34rem]"
    >
      <OrderSummaryHeader headingLevel={level} />
      <OrderSummaryLines>
        {/* By name: a line of the cart holds more than an element of the page may have. */}
        {items.map(({ id, name, image, quantity, unavailable, options = {}, ...item }) => (
          <CartLine
            key={id}
            density="compact"
            readOnly
            status={unavailable ? "unavailable" : "default"}
            {...{ name, quantity, labels: labels.line }}
          >
            {typeof image === "string" ? (
              <CartLineImage src={image} count={quantity} />
            ) : (
              image && <CartLineImage count={quantity}>{image}</CartLineImage>
            )}
            <CartLineTitle />
            <CartLineOptions>
              {Object.entries(options).map(([label, value]) => (
                <CartLineOption key={label} label={label} value={value} />
              ))}
            </CartLineOptions>
            <CartLinePrice value={item.total ?? multiplyMoney(item.price, quantity, currency)} />
          </CartLine>
        ))}
      </OrderSummaryLines>
      <OrderSummaryRows>
        <OrderSummaryRow label={labels.pieces(count)} value={sums.goods} />
        {sums.extras?.map(({ label, value }) => (
          <OrderSummaryRow
            key={label}
            tone={value.startsWith("-") ? "discount" : "default"}
            {...{ label, value }}
          />
        ))}
        <OrderSummaryRow
          label={labels.delivery}
          value={sums.delivery}
          pending={sums.delivery === null}
          free
        />
      </OrderSummaryRows>
      <OrderSummaryTotal label={totalLabel} tax={tax} />
    </OrderSummary>
  );
}
