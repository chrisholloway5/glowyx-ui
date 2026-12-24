"use client";

import { Button, Form, ReturnsPicker } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours is a file: image: "/shirt.jpg". */
const picture = (ground: string, shape: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><path fill="${ground}" d="M0 0h160v160H0z"/>${shape}</svg>`)}`;
const mug = picture(
  "#e3ebe4",
  '<path fill="none" stroke="#5f8168" stroke-width="10" d="M106 66h10c18 0 18 34 0 34h-10"/><path fill="#5f8168" d="M44 52h64v52c0 10-6 16-16 16H60c-10 0-16-6-16-16z"/>',
);

const items = [
  {
    id: "mug",
    name: "Stoneware mug",
    image: mug,
    options: [{ label: "Colour", value: "Moss" }],
    quantity: 4,
    price: "18.00",
  },
];

const reasons = [
  { value: "mind", label: "I changed my mind" },
  {
    value: "damaged",
    label: "It arrived damaged",
    note: "optional" as const,
    photo: "required" as const,
  },
];

export default function ReturnsPickerDamaged() {
  return (
    <Form
      aria-label="Report damage"
      className="w-full max-w-xl"
      onSubmit={(event) => event.preventDefault()}
    >
      <ReturnsPicker
        items={items}
        reasons={reasons}
        reasonRequired
        defaultValue={[{ id: "mug", quantity: 1, reason: "damaged" }]}
        name="returns"
        required
        currency="EUR"
        locale="en-IE"
      >
        <Button type="submit" className="self-start">
          Send
        </Button>
      </ReturnsPicker>
    </Form>
  );
}
