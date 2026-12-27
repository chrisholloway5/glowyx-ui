"use client";

import {
  Button,
  ChoiceCardDescription,
  ChoiceCardTitle,
  ChoiceChip,
  ChoiceChips,
  Field,
  FieldError,
  FieldLabel,
  Form,
  InlineMessage,
  Input,
  OrderSummary,
  OrderSummaryHeader,
  OrderSummaryNote,
  OrderSummaryRow,
  OrderSummaryRows,
  OrderSummaryTotal,
  PayButton,
  type PayStatus,
  RadioCard,
  RadioGroup,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  useNow,
} from "glowyx-ui";
import { type ReactNode, type Ref, useState } from "react";
import { kitchen } from "@/content/house";
import { order } from "@/content/words";
import { idOfOrder } from "@/lib/basket";
import { sayMoment } from "@/lib/moments";
import { dishOf, drivesTo, type Line, priceOfLine, sumsOf, timesFor, type Way } from "@/lib/orders";
import { priceOf } from "@/lib/prices";
import { isPretend, placeOrder } from "@/lib/server";
import { GuestFields } from "./guest-fields";
import { PageHead } from "./page-head";

const words = order.checkout;

export interface OrderCheckoutProps {
  lines: readonly Line[];
  titleRef: Ref<HTMLHeadingElement>;
  onBack: () => void;
  onDone: (code: string) => void;
}

/** One question of the checkout, with its name above it. */
function Question({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="grid min-w-0 gap-5 border-border border-t pt-8">
      <legend className="float-left mb-1 w-full font-serif text-3xl">{title}</legend>
      {children}
    </fieldset>
  );
}

/** How it gets there, when, for whom, and what it comes to. Everything is on one page, in this order. */
export function OrderCheckout({ lines, titleRef, onBack, onDone }: OrderCheckoutProps) {
  const now = useNow() ?? Date.now();
  const [way, setWay] = useState<Way>("fetch");
  const [isLater, setLater] = useState(false);
  const [time, setTime] = useState<string | null>(null);
  const [tip, setTip] = useState(0);
  const [status, setStatus] = useState<PayStatus>("idle");
  const [message, setMessage] = useState<string>();
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { first, later } = timesFor(way, now);
  const sums = sumsOf(lines, way, tip);
  const isTooLittle = Number(sums.missing) > 0;
  const { delivery, postcodes, tips } = {
    ...kitchen,
    ...kitchen.delivery,
    delivery: kitchen.delivery,
  };
  const times = later.map((value) => ({ value, label: sayMoment(value, now) }));
  // A time that has gone by in the meantime can't be chosen any more.
  const chosen = time && later.includes(time) ? time : null;

  async function send(values: Record<string, unknown>) {
    if (isTooLittle || !first) return;
    const said = (name: string) => String(values[name] ?? "").trim();
    setStatus("pending");
    setMessage(undefined);
    try {
      const answer = await placeOrder({
        id: idOfOrder(),
        lines: [...lines],
        way,
        tip,
        at: isLater ? chosen : null,
        name: said("name"),
        email: said("email"),
        phone: said("phone"),
        street: said("street"),
        postcode: said("postcode"),
      });
      if ("order" in answer) return onDone(answer.order.code);
      if (answer.field) setErrors({ [answer.field]: answer.error });
      else setMessage(answer.error);
      setStatus(answer.field ? "idle" : "error");
    } catch {
      setMessage(words.failed);
      setStatus("error");
    }
  }

  return (
    <>
      <PageHead title={words.title} titleRef={titleRef}>
        <Button variant="link" className="mt-3" onClick={onBack}>
          {order.back}
        </Button>
      </PageHead>
      <Form onFormSubmit={send} errors={errors} className="mx-auto max-w-xl gap-12 px-4 pb-24">
        <Question title={words.way}>
          <RadioGroup
            aria-label={words.way}
            value={way}
            onValueChange={(value) => setWay(value as Way)}
            className="grid gap-3 sm:grid-cols-2"
          >
            <RadioCard value="fetch">
              <ChoiceCardTitle>{words.fetch}</ChoiceCardTitle>
              <ChoiceCardDescription>{words.fetchWhere}</ChoiceCardDescription>
            </RadioCard>
            <RadioCard value="bring">
              <ChoiceCardTitle>{words.bring}</ChoiceCardTitle>
              <ChoiceCardDescription>
                {words.bringWhere(
                  postcodes.join(", "),
                  priceOf(delivery.price),
                  priceOf(delivery.freeFrom),
                )}
              </ChoiceCardDescription>
            </RadioCard>
          </RadioGroup>
          {way === "bring" && (
            <>
              <Field name="street">
                <FieldLabel>{words.street}</FieldLabel>
                <Input required autoComplete="street-address" />
                <FieldError>{words.streetMissing}</FieldError>
              </Field>
              <Field
                name="postcode"
                validate={(value) =>
                  drivesTo(String(value ?? "")) ? null : words.tooFar(postcodes.join(", "))
                }
              >
                <FieldLabel>{words.postcode}</FieldLabel>
                <Input autoComplete="postal-code" aria-required="true" className="max-w-40" />
                <FieldError />
              </Field>
            </>
          )}
        </Question>

        <Question title={words.when}>
          {first ? (
            <RadioGroup
              aria-label={words.when}
              value={isLater ? "later" : "soon"}
              onValueChange={(value) => setLater(value === "later")}
              className="grid gap-3 sm:grid-cols-2"
            >
              <RadioCard value="soon">
                <ChoiceCardTitle>{words.soon}</ChoiceCardTitle>
                <ChoiceCardDescription>{sayMoment(first, now)}</ChoiceCardDescription>
              </RadioCard>
              <RadioCard value="later">
                <ChoiceCardTitle>{words.later}</ChoiceCardTitle>
                <ChoiceCardDescription>{words.laterWhy}</ChoiceCardDescription>
              </RadioCard>
            </RadioGroup>
          ) : (
            <InlineMessage tone="warning">{words.closed}</InlineMessage>
          )}
          {isLater && (
            <Field name="at" validate={() => (chosen ? null : words.timeMissing)}>
              <FieldLabel>{words.time}</FieldLabel>
              <Select items={times} value={chosen} onValueChange={setTime}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={words.timeChoose} />
                </SelectTrigger>
                <SelectContent>
                  {times.map(({ value, label }) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError />
            </Field>
          )}
        </Question>

        <Question title={words.who}>
          <GuestFields phoneWhy={words.phoneWhy} />
        </Question>

        <Question title={words.tip}>
          <ChoiceChips
            aria-label={words.tip}
            value={String(tip)}
            onValueChange={(value) => setTip(Number(value ?? 0))}
            size="lg"
          >
            {tips.map((each) => (
              <ChoiceChip key={each} value={String(each)}>
                {each === 0 ? words.tipNone : `${each}%`}
              </ChoiceChip>
            ))}
          </ChoiceChips>
          <p className="text-muted-foreground text-sm">{words.tipWhy}</p>
        </Question>

        <div className="grid gap-6">
          <OrderSummary total={sums.total} variant="receipt" announce labels={{ title: words.sum }}>
            <OrderSummaryHeader />
            <OrderSummaryRows>
              {lines.map((line) => (
                <OrderSummaryRow
                  key={line.id}
                  label={`${line.quantity} × ${dishOf(line)?.name}`}
                  value={Number(priceOfLine(line)) * line.quantity}
                />
              ))}
              {way === "bring" && (
                <OrderSummaryRow label={words.delivery} value={sums.delivery} free />
              )}
              {tip > 0 && <OrderSummaryRow label={`${words.thanks}, ${tip}%`} value={sums.tip} />}
            </OrderSummaryRows>
            <OrderSummaryTotal />
            <OrderSummaryNote>{words.payNote}</OrderSummaryNote>
          </OrderSummary>
          <PayButton
            action="order"
            amount={sums.total}
            status={status}
            message={message}
            blocked={
              isTooLittle
                ? words.tooLittle(priceOf(sums.missing))
                : first
                  ? undefined
                  : words.closed
            }
            labels={{ order: words.pay }}
          />
          {isPretend && (
            <p className="text-pretty text-center text-muted-foreground text-xs/5">
              {order.sample}
            </p>
          )}
        </div>
      </Form>
    </>
  );
}
