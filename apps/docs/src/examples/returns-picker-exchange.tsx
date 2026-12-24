"use client";

import {
  Button,
  Field,
  FieldError,
  FieldLabel,
  Form,
  ReturnsPicker,
  ReturnsPickerItem,
  ReturnsPickerReason,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "glowyx-ui";
import { useState } from "react";

/** Drawn here so that nothing has to be loaded. Yours is a file: image: "/shirt.jpg". */
const picture = (ground: string, shape: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><path fill="${ground}" d="M0 0h160v160H0z"/>${shape}</svg>`)}`;
const shirt = picture(
  "#dfe5ee",
  '<path fill="#6f86a8" d="M60 34l-30 14-12 34 18 8 6-12v52h76V78l6 12 18-8-12-34-30-14c-6 10-34 10-40 0z"/>',
);
const trousers = picture(
  "#e6e2ec",
  '<path fill="#6d6186" d="M52 26h56l10 108H92L80 62l-12 72H42z"/>',
);

const items = [
  {
    id: "shirt",
    name: "Linen shirt",
    image: shirt,
    options: [{ label: "Size", value: "M" }],
    quantity: 1,
    price: "49.00",
  },
  {
    id: "trousers",
    name: "Cotton trousers",
    image: trousers,
    options: [{ label: "Size", value: "M" }],
    quantity: 1,
    price: "79.00",
  },
];

const reasons = [
  { value: "small", label: "Too small" },
  { value: "large", label: "Too large" },
];

const outcomes = [
  { value: "exchange", label: "Another size", detail: "Sent once yours has arrived" },
  { value: "money", label: "Money back", detail: "To the card you paid with" },
];

const sizes = [
  { value: "s", label: "S" },
  { value: "l", label: "L" },
  { value: "xl", label: "XL, 2 left" },
];

export default function ReturnsPickerExchange() {
  const [outcome, setOutcome] = useState("exchange");
  return (
    <Form
      aria-label="Exchange or return"
      className="w-full max-w-xl"
      onSubmit={(event) => event.preventDefault()}
    >
      <ReturnsPicker
        items={items}
        reasons={reasons}
        outcomes={outcomes}
        outcome={outcome}
        onOutcomeChange={setOutcome}
        defaultValue={[{ id: "shirt", quantity: 1, reason: "small" }]}
        name="returns"
        required
        currency="EUR"
        locale="en-IE"
        renderItem={(item) => (
          <ReturnsPickerItem item={item}>
            <ReturnsPickerReason />
            {outcome === "exchange" && (
              <Field name={`size-${item.id}`}>
                <FieldLabel>New size</FieldLabel>
                <Select items={sizes} required>
                  <SelectTrigger className="max-w-sm">
                    <SelectValue placeholder="Choose a size" />
                  </SelectTrigger>
                  <SelectContent>
                    {sizes.map(({ value, label }) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError>Choose a size.</FieldError>
              </Field>
            )}
          </ReturnsPickerItem>
        )}
      >
        <Button type="submit" className="self-start">
          {outcome === "exchange" ? "Ask for the exchange" : "Send it back"}
        </Button>
      </ReturnsPicker>
    </Form>
  );
}
