"use client";

import {
  Button,
  Field,
  FieldError,
  FieldLabel,
  Form,
  SeatPicker,
  SeatPickerMap,
  seatBlock,
} from "glowyx-ui";
import { useState } from "react";

// Two and two, with the aisle between them, and five at the back.
const seats = [
  ...seatBlock({ rows: ["1", "2", "3", "4", "5", "6"], perRow: 4, aisleAfter: 2 }),
  ...seatBlock({ rows: ["7"], perRow: 5, origin: { x: 0, y: 6 } }),
].map((seat) => ({
  ...seat,
  number: "ABCDE".charAt(Number(seat.number) - 1),
  status: ["1-1", "1-2", "3-4", "5-1"].includes(seat.id) ? ("taken" as const) : seat.status,
}));

const decor = [
  { x: 0.5, y: -1.4, width: 2, height: 0.9, label: "Driver" },
  { x: 3.75, y: -1.4, width: 1.5, height: 0.9, label: "Door" },
];

export default function SeatPickerBus() {
  const [sent, setSent] = useState<string | null>(null);
  return (
    <Form
      className="w-full max-w-xs"
      onSubmit={(event) => {
        event.preventDefault();
        setSent(String(new FormData(event.currentTarget).get("seat")));
      }}
    >
      <Field name="seat">
        <FieldLabel>Your seat on the bus</FieldLabel>
        <SeatPicker
          required
          max={1}
          seatShape="square"
          seats={seats}
          labels={{ place: ({ row, numbers }) => `Seat ${row}${numbers.join(", ")}` }}
        >
          <SeatPickerMap decor={decor} showRows={false} />
        </SeatPicker>
        <FieldError match="valueMissing">Choose a seat first.</FieldError>
      </Field>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit">Go on</Button>
        {sent && <output className="text-muted-foreground text-sm">Sent: {sent}</output>}
      </div>
    </Form>
  );
}
