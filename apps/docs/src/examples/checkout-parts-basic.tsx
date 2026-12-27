"use client";

import {
  CheckoutAddress,
  CheckoutAside,
  CheckoutContact,
  CheckoutDelivery,
  CheckoutFrame,
  CheckoutHeader,
  CheckoutMain,
  CheckoutPayment,
  CheckoutPlaceOrder,
  CheckoutSummaryBar,
  ErrorSummary,
  Form,
  MoneyProvider,
  OrderSummaryRow,
  OrderSummaryRows,
  OrderSummaryTotal,
} from "glowyx-ui";
import { useState } from "react";

const deliveries = [
  { value: "post", title: "By post", arrives: "2027-01-08", price: "4.90" },
  { value: "courier", title: "By courier", arrives: "2027-01-06", price: "9.90" },
];

export default function CheckoutPartsBasic() {
  const [delivery, setDelivery] = useState<string | null>(null);
  const chosen = deliveries.find(({ value }) => value === delivery);
  // Your server works this out. Here it is 59.00 for the goods.
  const total = { post: "63.90", courier: "68.90" }[delivery ?? ""] ?? "59.00";
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <CheckoutFrame
        total={total}
        summary={
          <>
            <OrderSummaryRows>
              <OrderSummaryRow label="2 items" value="59.00" />
              <OrderSummaryRow label="Delivery" value={chosen?.price} pending={!chosen} />
            </OrderSummaryRows>
            <OrderSummaryTotal />
          </>
        }
        defaultValues={{ "delivery.country": "IE" }}
      >
        <CheckoutHeader shop="Pellwick" href="#cart">
          <a href="#help">Help</a>
        </CheckoutHeader>
        <CheckoutSummaryBar />
        <CheckoutMain>
          <Form aria-label="Checkout">
            <ErrorSummary />
            <CheckoutContact phone="optional" />
            <CheckoutAddress first={["IE", "GB", "DE"]} />
            <CheckoutDelivery options={deliveries} onOptionChange={setDelivery} />
            <CheckoutPayment />
            <CheckoutPlaceOrder
              terms="With your order you agree to our terms of sale."
              onPlaceOrder={async ({ id, amount, data }) => {
                // Send all three to your server, and return what it answers.
                await new Promise((resolve) => setTimeout(resolve, 1500));
                console.info("Order", id, amount, data.get("email"));
              }}
            />
          </Form>
        </CheckoutMain>
        <CheckoutAside />
      </CheckoutFrame>
    </MoneyProvider>
  );
}
