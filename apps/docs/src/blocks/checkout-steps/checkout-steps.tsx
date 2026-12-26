"use client";

import {
  AddressDisplay,
  addressField,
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
  DescriptionList,
  Field,
  FieldError,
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
  PaymentFieldFrame,
  PaymentMark,
  PaymentMethod,
  PaymentMethodPanel,
  PaymentMethodPicker,
  PickupPicker,
  taxIn,
  useAddressState,
  useCheckoutDraft,
} from "glowyx-ui";
import { type ReactNode, useId, useMemo, useState } from "react";
import {
  addressIn,
  answerOf,
  type CheckoutKnownAddress,
  type CheckoutSettled,
  type CheckoutStep,
  type CheckoutSums,
  choiceIn,
  daysOf,
  settledBy,
  steps,
  sumsOf,
  waysTo,
} from "./checkout-steps-answers";
import {
  type CheckoutMethod,
  type CheckoutWaysTo,
  countries as ourCountries,
  currency as ourCurrency,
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

type Labels = typeof ourLabels;

/** What is ordered. There is nothing of a card or an account in it. */
export interface CheckoutStepsOrder {
  /** A second try after a lost answer has the same, so that your server knows that it has the order. */
  id: string;
  /** The sum on the button, for you to compare with yours. */
  amount: string;
  /** What was entered, by the names of the fields: `email`, `"delivery.city"`, `shipping`, `pickup`. */
  values: CheckoutValues;
  /** The `value` of the way to pay. */
  method: string;
}

/** `number` is that of the order, and shown. An `error` leaves the page as it is, with the reason. */
export type CheckoutStepsAnswer = PayAnswer | { number: string };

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
  items?: typeof ourItems | undefined;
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
  /** The name under which the browser keeps what is typed. `null` keeps nothing. */
  keepAs?: string | null | undefined;
  /** Checks a step on your server. With an `error` it stays open and says why. */
  onStep?:
    | ((
        step: CheckoutStep,
        values: CheckoutValues,
      ) => Promise<{ error?: string | undefined } | undefined>)
    | undefined;
  /** Places the order. Leave it out, and the last button only shows what it would do. */
  onPlaceOrder?: ((order: CheckoutStepsOrder) => Promise<CheckoutStepsAnswer>) | undefined;
  now?: InstantLike | undefined;
  timeZone?: string | undefined;
  currency?: string | undefined;
  locale?: string | undefined;
  labels?: { [Name in keyof Labels]?: Labels[Name] } | undefined;
}

/** What a sample order does: it takes a moment, as a request would. */
const moment = () =>
  new Promise<CheckoutStepsAnswer>((resolve) => setTimeout(() => resolve({ number: "1042" }), 900));

const firstOpen = (settled: CheckoutSettled) =>
  steps.find((step) => settled[step] === undefined) ?? "check";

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
  onPlaceOrder = moment,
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

  const draft = useCheckoutDraft(keepAs ?? undefined);
  const values: CheckoutValues = { ...known, ...draft.values };
  const [method, setMethod] = useState<string | null>(null);
  const address = addressIn(values, saved);
  const way = waysTo(ways, address.country);
  const choice = choiceIn(values, way);
  const facts = { values, address, choice, method };

  // What each step was answered with. Whether it still holds is seen from what stands there now.
  const [settled, setSettled] = useState<CheckoutSettled>(() => settledBy(facts));
  const [settledFor, setSettledFor] = useState(address.country);
  /** Where the page begins, while its address names no step: at the first thing that is missing. */
  const [start, setStart] = useState(() => firstOpen(settledBy(facts)));
  const [turn, setTurn] = useState(draft.turn);
  if (turn !== draft.turn) {
    // The browser has put back what was typed before a reload, or it was emptied.
    const known = settledBy(facts);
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
  const step = [asked, start].find((one) => one && canOpen(one)) ?? missing;
  const go = (next: string | null) => {
    if (!next || next === step) return;
    // So that Back finds this step, also when the page began without one in its address.
    setAddress({ step }, { history: "replace" });
    setAddress({ step: next as CheckoutStep });
  };

  const [problem, setProblem] = useState<{ step: CheckoutStep; text: string }>();
  const [isRefused, setRefused] = useState(false);
  const goOn = (step: CheckoutStep) => async () => {
    setProblem(undefined);
    try {
      const answer = await onStep?.(step, values);
      if (answer?.error) {
        setProblem({ step, text: answer.error });
        return false;
      }
    } catch (error) {
      console.error(error);
      setProblem({ step, text: labels.failed });
      return false;
    }
    const answer = answerOf(step, facts);
    setSettled((last) => ({ ...last, [step]: answer }));
    if (step === "delivery") setSettledFor(address.country);
    if (step === "payment") setRefused(false);
    return true;
  };

  const [placed, setPlaced] = useState<{ number?: string; email: string }>();
  const sums = sumsOf(items, choice, currency);
  const countryName = useMemo(
    () => new Intl.DisplayNames(locale, { type: "region" }).of(address.country || "ZZ") ?? "",
    [locale, address.country],
  );
  const place = async (id: string) => {
    setRefused(false);
    const { total: amount } = sums;
    const answer = await onPlaceOrder({ id, amount, values, method: method ?? "" });
    if (answer && "error" in answer) {
      setRefused(true);
      return answer;
    }
    if (answer && "status" in answer && answer.status !== "paid") return answer;
    const email = typeof values.email === "string" ? values.email : "";
    setPlaced({ email, ...(answer && "number" in answer && { number: answer.number }) });
    draft.clear();
    return { status: "paid" } as const;
  };

  const stateOf = (one: CheckoutStep) => {
    if (one === step) return undefined;
    if (one === "payment" && isRefused) return "error" as const;
    return wasAnswered(one) && !holds(one) ? ("error" as const) : undefined;
  };
  const next = (one: CheckoutStep) => (
    <>
      <InlineMessage tone="error" live="assertive" className="mt-4 empty:hidden">
        {problem?.step === one ? problem.text : null}
      </InlineMessage>
      <CheckoutSectionContinue onContinue={goOn(one)}>{labels.next}</CheckoutSectionContinue>
    </>
  );
  const summary = { items, sums, taxRate, currency, locale, labels };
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
        <div className="min-w-0 border-border border-b bg-muted px-4 py-3 @2xl/checkout:px-8 @5xl/checkout:hidden">
          <Summary {...summary} name={labels.bar} level={level} isFolded />
        </div>
        <CheckoutMain restoredLabel={labels.restored} clearLabel={labels.clear}>
          {placed ? (
            <div className="flex flex-col gap-2">
              <Heading
                ref={takesFocus}
                tabIndex={-1}
                className="m-0 font-semibold text-2xl/8 outline-none"
              >
                {labels.placed}
              </Heading>
              <p className="m-0 text-muted-foreground wrap-anywhere">
                {placed.number && `${labels.number(placed.number)} `}
                {labels.receipt(placed.email)}
              </p>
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
                    <InlineMessage
                      tone="info"
                      live="polite"
                      size="md"
                      className="mb-4 empty:hidden"
                    >
                      {wasAnswered("delivery") && settledFor !== address.country
                        ? labels.reopened(countryName)
                        : null}
                    </InlineMessage>
                    <CheckoutDelivery
                      title={null}
                      options={way.options}
                      pickup={
                        way.places &&
                        way.places.length > 0 && (
                          <PickupPicker
                            name="pickup"
                            required
                            places={way.places}
                            value={typeof values.pickup === "string" ? values.pickup : null}
                            onValueChange={(id) => draft.keep({ pickup: id ?? undefined })}
                            {...{ now, timeZone, locale, labels: labels.places }}
                          />
                        )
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
                      <Field name="method">
                        <PaymentMethodPicker
                          required
                          value={method}
                          onValueChange={setMethod}
                          {...{ currency, locale, labels: labels.methods }}
                        >
                          {methods.map(({ kind, hasFields, ...one }) => (
                            <PaymentMethod
                              key={one.value}
                              {...one}
                              mark={<PaymentMark kind={kind} />}
                            >
                              {hasFields && (
                                <PaymentMethodPanel>
                                  {payment ?? <GreyFields names={labels.card} />}
                                </PaymentMethodPanel>
                              )}
                            </PaymentMethod>
                          ))}
                        </PaymentMethodPicker>
                        <FieldError>{labels.methodMissing}</FieldError>
                      </Field>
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
                    />
                  </Form>
                </CheckoutSectionContent>
              </CheckoutSection>
            </Checkout>
          )}
        </CheckoutMain>
        <CheckoutAside className="@max-5xl/checkout:hidden">
          <Summary {...summary} name={labels.summary.title} level={level} />
        </CheckoutAside>
      </CheckoutFrame>
    </MoneyProvider>
  );
}

/** Where the fields of your payment provider go. They are grey, since none of the page's own may be there. */
function GreyFields({ names }: { names: readonly string[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 @sm:grid-cols-2">
      {names.map((name, i) => (
        <PaymentFieldFrame
          key={name}
          label={name}
          loading
          className={i === 0 ? "@sm:col-span-2" : ""}
        >
          {null}
        </PaymentFieldFrame>
      ))}
    </div>
  );
}

interface SummaryProps {
  items: typeof ourItems;
  sums: CheckoutSums;
  taxRate: number | null;
  currency: string;
  locale: string;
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
  taxRate,
  currency,
  locale,
  labels,
  name,
  level,
  isFolded,
}: SummaryProps) {
  const count = items.reduce((sum, { quantity }) => sum + quantity, 0);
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
        {items.map(({ id, image, options = {}, ...item }) => (
          <CartLine
            key={id}
            density="compact"
            readOnly
            {...{ currency, locale, labels: labels.line }}
            {...item}
          >
            {typeof image === "string" ? (
              <CartLineImage src={image} count={item.quantity} />
            ) : (
              image && <CartLineImage count={item.quantity}>{image}</CartLineImage>
            )}
            <CartLineTitle />
            <CartLineOptions>
              {Object.entries(options).map(([label, value]) => (
                <CartLineOption key={label} label={label} value={value} />
              ))}
            </CartLineOptions>
            <CartLinePrice
              value={item.total ?? multiplyMoney(item.price, item.quantity, currency)}
            />
          </CartLine>
        ))}
      </OrderSummaryLines>
      <OrderSummaryRows>
        <OrderSummaryRow label={labels.pieces(count)} value={sums.goods} />
        <OrderSummaryRow
          label={labels.delivery}
          value={sums.delivery}
          pending={sums.delivery === null}
          free
        />
      </OrderSummaryRows>
      <OrderSummaryTotal
        label={sums.delivery === null ? labels.summary.estimatedTotal : labels.summary.total}
        tax={taxRate === null ? null : taxIn(sums.total, taxRate, currency)}
      />
    </OrderSummary>
  );
}
