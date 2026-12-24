"use client";

import {
  Button,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldTrigger,
  FieldTriggerValue,
  Form,
  FormValue,
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "glowyx-ui";
import { useRef, useState } from "react";

const rows = ["A", "B", "C"];
const places = [1, 2, 3, 4, 5, 6];

export default function FieldTriggerForm() {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [seat, setSeat] = useState<string | null>(null);
  const [sent, setSent] = useState("");

  return (
    <Form<{ seat: string }>
      aria-label="Booking"
      className="w-full max-w-sm"
      onFormSubmit={(values) => setSent(`Seat ${values.seat} is yours.`)}
    >
      <Field name="seat">
        <FieldLabel>Seat</FieldLabel>
        <FormValue value={seat} required focusRef={trigger}>
          {(field) => (
            <Popover open={open} onOpenChange={setOpen}>
              <PopoverTrigger
                ref={trigger}
                render={
                  <FieldTrigger placeholder="Choose a seat" {...field}>
                    <FieldTriggerValue>{seat}</FieldTriggerValue>
                  </FieldTrigger>
                }
              />
              <PopoverContent sideOffset={6} className="w-(--anchor-width)">
                <PopoverTitle>Seats</PopoverTitle>
                <div className="grid grid-cols-6 gap-2">
                  {rows.flatMap((row) =>
                    places.map((place) => (
                      <Button
                        key={row + place}
                        size="sm"
                        variant={seat === row + place ? "default" : "outline"}
                        aria-pressed={seat === row + place}
                        className="px-0"
                        onClick={() => {
                          setSeat(row + place);
                          setOpen(false);
                        }}
                      >
                        {row + place}
                      </Button>
                    )),
                  )}
                </div>
              </PopoverContent>
            </Popover>
          )}
        </FormValue>
        <FieldDescription>Row A is next to the stage.</FieldDescription>
        <FieldError match="valueMissing">Choose a seat first.</FieldError>
      </Field>
      <Button type="submit" className="self-start">
        Book
      </Button>
      <p role="status" className="text-sm empty:-mt-6">
        {sent}
      </p>
    </Form>
  );
}
