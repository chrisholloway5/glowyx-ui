"use client";

import {
  Button,
  PaymentMark,
  PaymentMethod,
  PaymentMethodPanel,
  PaymentMethodPicker,
} from "glowyx-ui";
import { useState } from "react";

export default function PaymentMethodPickerDeclined() {
  const [method, setMethod] = useState<string | null>("northern");
  return (
    <PaymentMethodPicker
      className="max-w-md"
      variant="rows"
      value={method}
      onValueChange={setMethod}
    >
      <PaymentMethod
        value="northern"
        title="Northern Card"
        detail="Ends in 4242"
        mark={<PaymentMark initials="NC" />}
        status="declined"
        message={
          <>
            Your bank said no, often because of a limit.{" "}
            <Button variant="link" onClick={() => setMethod("new")}>
              Use another card
            </Button>
          </>
        }
      />
      <PaymentMethod
        value="valley"
        title="Valley Bank"
        detail="Ends in 0019"
        mark={<PaymentMark initials="VBK" />}
        status="expired"
        message="Expired in November"
      />
      <PaymentMethod value="new" title="Another card" mark={<PaymentMark kind="card" />}>
        <PaymentMethodPanel>Your payment provider's fields go here.</PaymentMethodPanel>
      </PaymentMethod>
    </PaymentMethodPicker>
  );
}
