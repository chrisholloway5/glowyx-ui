"use client";

import {
  Field,
  FieldLabel,
  MaskedInput,
  masks,
  PaymentFieldFrame,
  PaymentMark,
  PaymentMethod,
  PaymentMethodPanel,
  PaymentMethodPicker,
  useTokenStyles,
} from "glowyx-ui";
import { useState } from "react";

/** Stands in for the frame of your payment provider. What is typed into it never reaches your page. */
function CardNumber() {
  const styles = useTokenStyles();
  const [isFocused, setIsFocused] = useState(false);
  return (
    <PaymentFieldFrame
      label="Card number"
      loading={!styles}
      focused={isFocused}
      start={<PaymentMark kind="card" size="sm" />}
    >
      {styles && (
        <iframe
          title="Card number"
          className="block h-5 w-full"
          srcDoc={`<!doctype html><html lang="en"><title>Card number</title><style>body{margin:0}input{display:block;box-sizing:border-box;width:100%;height:20px;padding:0;border:0;outline:0;background:none;color:${styles.color};font:${styles.fontSize} ${styles.fontFamily}}input::placeholder{color:${styles.placeholderColor};opacity:1}</style><input aria-label="Card number" placeholder="1234 1234 1234 1234" inputmode="numeric" autocomplete="off">`}
          onLoad={({ currentTarget }) => {
            const input = currentTarget.contentDocument?.querySelector("input");
            input?.addEventListener("focus", () => setIsFocused(true));
            input?.addEventListener("blur", () => setIsFocused(false));
          }}
        />
      )}
    </PaymentFieldFrame>
  );
}

export default function PaymentMethodPickerBasic() {
  return (
    <PaymentMethodPicker className="max-w-md" name="method" defaultValue="card">
      <PaymentMethod value="card" title="Card" mark={<PaymentMark kind="card" />}>
        <PaymentMethodPanel>
          <CardNumber />
        </PaymentMethodPanel>
      </PaymentMethod>
      <PaymentMethod value="bank" title="Direct debit" mark={<PaymentMark kind="bank" />}>
        <PaymentMethodPanel>
          <Field name="iban">
            <FieldLabel>IBAN</FieldLabel>
            <MaskedInput mask={masks.iban} uppercase />
          </Field>
        </PaymentMethodPanel>
      </PaymentMethod>
      <PaymentMethod
        value="invoice"
        title="Invoice"
        detail="Pay within 14 days"
        mark={<PaymentMark kind="invoice" />}
      >
        <PaymentMethodPanel>
          You get it by email as soon as your order is on its way.
        </PaymentMethodPanel>
      </PaymentMethod>
    </PaymentMethodPicker>
  );
}
