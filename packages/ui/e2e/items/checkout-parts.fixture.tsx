import {
  CheckoutAddress,
  CheckoutAside,
  CheckoutContact,
  CheckoutDelivery,
  CheckoutFrame,
  CheckoutGroup,
  CheckoutHeader,
  CheckoutMain,
  CheckoutPayment,
  CheckoutPlaceOrder,
  CheckoutSummaryBar,
  type CheckoutValues,
  ErrorSummary,
  Field,
  FieldLabel,
  Form,
  Input,
  MoneyProvider,
  OrderSummaryTotal,
  useCheckoutDraft,
} from "glowyx-ui";
import { useRef, useState } from "react";

const deliveries = [
  { value: "post", title: "By post", price: "4.90" },
  { value: "courier", title: "By courier", price: "9.90" },
];
const filled: CheckoutValues = {
  email: "ida@example.com",
  "delivery.name": "Ida",
  "delivery.line1": "Quay Street 12",
  "delivery.city": "Galway",
  "delivery.country": "IE",
  shipping: "post",
};

/** Stands for a provider's own page. It counts how often it was loaded. */
const provider = "<script>parent.loads=(parent.loads||0)+1</script>";

function Page({ start }: { start?: CheckoutValues }) {
  const draft = useCheckoutDraft("e2e");
  const [orders, setOrders] = useState<string[]>([]);
  const answer = useRef(() => {});
  const [way, setWay] = useState<string | null>(null);
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <CheckoutFrame
        draft={draft}
        total={way === "courier" ? "68.90" : "63.90"}
        summary={<OrderSummaryTotal />}
        defaultValues={{ "delivery.country": "IE", ...start }}
      >
        <CheckoutHeader shop="Pellwick & Daughters, Ropemakers" href="#cart">
          <a href="#help">Help</a>
        </CheckoutHeader>
        <CheckoutSummaryBar />
        <CheckoutMain render={<main />}>
          <Form aria-label="Checkout">
            <ErrorSummary />
            <CheckoutContact news />
            <CheckoutAddress countries={["IE", "DE"]} />
            <CheckoutDelivery options={deliveries} onOptionChange={setWay} />
            <CheckoutGroup title="A few words">
              <Field name="card">
                <FieldLabel>Your words</FieldLabel>
                <Input
                  defaultValue={String(draft.values.card ?? "")}
                  onValueChange={(card) => draft.keep({ card })}
                />
              </Field>
            </CheckoutGroup>
            <CheckoutPayment>
              <Field name="payment.number">
                <FieldLabel>Card number</FieldLabel>
                <Input
                  autoComplete="off"
                  // As somebody does it who keeps every field in the same way.
                  onValueChange={(number) => draft.keep({ "payment.number": number })}
                />
              </Field>
              <iframe title="Provider" srcDoc={provider} height={40} />
            </CheckoutPayment>
            <CheckoutPlaceOrder
              onPlaceOrder={({ id, amount }) => {
                setOrders((last) => [...last, `${amount} ${id}`]);
                return new Promise<void>((resolve) => {
                  answer.current = resolve;
                });
              }}
            />
          </Form>
          <button type="button" onClick={() => answer.current()}>
            The server answers
          </button>
          <output data-testid="orders">{orders.length}</output>
        </CheckoutMain>
        <CheckoutAside />
      </CheckoutFrame>
    </MoneyProvider>
  );
}

export const Empty = () => <Page />;
export const Filled = () => <Page start={filled} />;
