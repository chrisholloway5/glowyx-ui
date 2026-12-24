"use client";

import {
  Button,
  Form,
  multiplyMoney,
  ReturnsPicker,
  ReturnsPickerSummary,
  type ReturnsPickerValue,
  sumMoney,
} from "glowyx-ui";
import { useState } from "react";

/** Drawn here so that nothing has to be loaded. Yours is a file: image: "/shirt.jpg". */
const picture = (ground: string, shape: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><path fill="${ground}" d="M0 0h160v160H0z"/>${shape}</svg>`)}`;
const shirt = picture(
  "#dfe5ee",
  '<path fill="#6f86a8" d="M60 34l-30 14-12 34 18 8 6-12v52h76V78l6 12 18-8-12-34-30-14c-6 10-34 10-40 0z"/>',
);
const socks = picture(
  "#ece6dc",
  '<path fill="#a8674f" d="M66 28h34v54l22 26c8 12-6 28-20 20L66 102z"/><path fill="#f3ead9" d="M66 36h34v9H66z"/>',
);
const mug = picture(
  "#e3ebe4",
  '<path fill="none" stroke="#5f8168" stroke-width="10" d="M106 66h10c18 0 18 34 0 34h-10"/><path fill="#5f8168" d="M44 52h64v52c0 10-6 16-16 16H60c-10 0-16-6-16-16z"/>',
);

const items = [
  {
    id: "shirt",
    name: "Linen shirt",
    image: shirt,
    options: [
      { label: "Colour", value: "Washed blue" },
      { label: "Size", value: "M" },
    ],
    quantity: 1,
    price: "49.00",
    until: "2027-01-14",
  },
  {
    id: "socks",
    name: "Wool socks",
    image: socks,
    quantity: 3,
    returnable: 2,
    price: "12.00",
    until: "2027-01-14",
  },
  {
    id: "mug",
    name: "Mug with your name",
    image: mug,
    quantity: 1,
    price: "18.00",
    blocked: "Made for you, so it can't go back",
  },
];

const reasons = [
  { value: "size", label: "It doesn't fit" },
  { value: "look", label: "It looks different than expected" },
  { value: "mind", label: "I changed my mind" },
  { value: "other", label: "Something else", note: "optional" as const },
];

const postage = "-4.90";

/** What each thing gives back. Yours comes from the shop, which knows of set prices and vouchers. */
const refundOf = (value: ReturnsPickerValue) =>
  value.map(({ id, quantity }) => {
    const item = items.find((item) => item.id === id);
    return {
      label: quantity > 1 ? `${quantity} × ${item?.name}` : item?.name,
      value: multiplyMoney(item?.price ?? "0", quantity, "EUR"),
    };
  });

export default function ReturnsPickerBasic() {
  const [value, setValue] = useState<ReturnsPickerValue>([{ id: "shirt", quantity: 1 }]);
  const [sent, setSent] = useState(false);
  const rows = [...refundOf(value), { label: "Return postage", value: postage }];
  return (
    <Form
      aria-label="Send something back"
      className="w-full max-w-4xl"
      onSubmit={(event) => {
        event.preventDefault();
        setSent(true);
      }}
    >
      <ReturnsPicker
        items={items}
        reasons={reasons}
        value={value}
        onValueChange={setValue}
        name="returns"
        required
        currency="EUR"
        locale="en-IE"
      >
        <ReturnsPickerSummary
          total={sumMoney(
            rows.map((row) => row.value),
            "EUR",
          )}
          rows={rows}
        >
          <Button type="submit">Get the return label</Button>
          <p role="status" className="text-muted-foreground empty:hidden">
            {sent && "The label is on its way to your inbox."}
          </p>
        </ReturnsPickerSummary>
      </ReturnsPicker>
    </Form>
  );
}
