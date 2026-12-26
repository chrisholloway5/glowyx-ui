"use client";

import {
  CheckoutFrame,
  CheckoutMain,
  CheckoutPayment,
  CheckoutPlaceOrder,
  Form,
  PaymentFieldFrame,
  PaymentMark,
  PaymentMethod,
  PaymentMethodPanel,
  PaymentMethodPicker,
} from "glowyx-ui";
import { useState } from "react";

export default function CheckoutPartsPayment() {
  const [tries, setTries] = useState(0);
  return (
    <CheckoutFrame total="63.90">
      <CheckoutMain>
        <Form aria-label="Payment">
          <CheckoutPayment>
            <PaymentMethodPicker name="method" defaultValue="card">
              <PaymentMethod value="card" title="Card" mark={<PaymentMark kind="card" />}>
                <PaymentMethodPanel>
                  {/* Your provider puts its own fields in here. Until then they are grey. */}
                  <PaymentFieldFrame label="Card number" loading>
                    {null}
                  </PaymentFieldFrame>
                </PaymentMethodPanel>
              </PaymentMethod>
              <PaymentMethod
                value="invoice"
                title="Invoice"
                detail="Pay within 14 days"
                mark={<PaymentMark kind="invoice" />}
              />
            </PaymentMethodPicker>
          </CheckoutPayment>
          <CheckoutPlaceOrder
            currency="EUR"
            locale="en-IE"
            onPlaceOrder={async () => {
              await new Promise((resolve) => setTimeout(resolve, 1000));
              setTries(tries + 1);
              // The first try is refused, so that you see what happens then.
              if (tries === 0) return { error: "Your bank said no.", notCharged: true };
            }}
          />
        </Form>
      </CheckoutMain>
    </CheckoutFrame>
  );
}
