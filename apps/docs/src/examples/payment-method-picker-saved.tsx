"use client";

import {
  Badge,
  MenuItem,
  MenuSeparator,
  PaymentMark,
  PaymentMethod,
  PaymentMethodActions,
  PaymentMethodPanel,
  PaymentMethodPicker,
} from "glowyx-ui";
import { useState } from "react";

const cards = [
  { id: "northern", title: "Northern Card", detail: "Ends in 4242", initials: "NC" },
  { id: "valley", title: "Valley Bank", detail: "Ends in 0019", initials: "VBK" },
];

export default function PaymentMethodPickerSaved() {
  const [saved, setSaved] = useState(cards);
  const [first, setFirst] = useState("northern");
  const [method, setMethod] = useState<string | null>("northern");

  function remove(id: string) {
    setSaved((all) => all.filter((card) => card.id !== id));
    if (method === id) setMethod(null);
  }
  return (
    <PaymentMethodPicker
      className="max-w-md"
      variant="rows"
      value={method}
      onValueChange={setMethod}
    >
      {saved.map(({ id, title, detail, initials }) => (
        <PaymentMethod
          key={id}
          value={id}
          title={title}
          detail={detail}
          mark={<PaymentMark initials={initials} />}
          badge={first === id && <Badge variant="outline">Default</Badge>}
        >
          <PaymentMethodActions>
            <MenuItem disabled={first === id} onClick={() => setFirst(id)}>
              Make it the default
            </MenuItem>
            <MenuSeparator />
            <MenuItem variant="destructive" onClick={() => remove(id)}>
              Remove
            </MenuItem>
          </PaymentMethodActions>
        </PaymentMethod>
      ))}
      <PaymentMethod value="new" title="Another card" mark={<PaymentMark kind="card" />}>
        <PaymentMethodPanel>Your payment provider's fields go here.</PaymentMethodPanel>
      </PaymentMethod>
    </PaymentMethodPicker>
  );
}
